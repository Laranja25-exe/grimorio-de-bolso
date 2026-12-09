//! Camada nativa do Grimório de Bolso.
//!
//! Responsabilidades (ADR-002): banco de dados, arquivos, criptografia, diálogos e integração
//! com o Windows. **Nenhuma regra de D&D vive aqui** — o motor de regras é TypeScript puro.

pub mod commands;
pub mod logging;
pub mod ocr;
#[cfg(windows)]
mod splash;
pub mod storage;
pub mod update;

use tauri::Manager;
use tauri_plugin_log::{Target, TargetKind};

use commands::AppState;

/// Instante em que o processo começou (medição de desempenho, M31).
pub static STARTED: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new();

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    STARTED.get_or_init(std::time::Instant::now);
    // B-24: na primeira abertura o WebView2 demora a ficar pronto; o Windows mostra "Preparando…".
    #[cfg(windows)]
    splash::start();
    tauri::Builder::default()
        // A janela principal nasce escondida (tauri.conf.json) e aparece com a página pronta, sem
        // mostrar uma tela vazia enquanto o WebView2 se prepara.
        .on_page_load(|webview, payload| {
            if payload.event() == tauri::webview::PageLoadEvent::Finished {
                if let Err(e) = webview.window().show() {
                    log::warn!("não foi possível mostrar a janela: {e}");
                }
                #[cfg(windows)]
                splash::close();
            }
        })
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_log::Builder::new()
                // O arquivo aceita tudo; quem filtra é o nível global, ajustado abaixo: detalhado (Info)
                // por padrão e depuração ampliada (Debug) quando ligada no Diagnóstico (prompt mestre §26).
                .level(log::LevelFilter::Debug)
                .targets([Target::new(TargetKind::LogDir { file_name: None }), Target::new(TargetKind::Stdout)])
                .max_file_size(5 * 1024 * 1024)
                .rotation_strategy(tauri_plugin_log::RotationStrategy::KeepSome(5))
                .format(|out, message, record| {
                    out.finish(format_args!(
                        "[{}] {} {}: {}",
                        storage::now_ms(),
                        record.level(),
                        record.target(),
                        logging::redact(&message.to_string())
                    ))
                })
                .build(),
        )
        .setup(|app| {
            // Garantia: se a página não avisar que carregou, a janela aparece mesmo assim.
            if let Some(main) = app.get_webview_window("main") {
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(20));
                    let _ = main.show();
                    #[cfg(windows)]
                    splash::close();
                });
            }
            // DNDC_DATA_DIR: pasta de dados isolada para testes automáticos e medições (M31). No
            // Windows a pasta padrão não segue variáveis de ambiente, então os testes usam esta.
            let data_dir = match std::env::var_os("DNDC_DATA_DIR") {
                Some(dir) if !dir.is_empty() => Ok(std::path::PathBuf::from(dir)),
                _ => app.path().app_data_dir(),
            };
            let storage = data_dir
                .map_err(|e| storage::StorageError::Invalid(format!("pasta de dados indisponível: {e}")))
                .and_then(storage::Storage::open)
                .map(|(s, report)| {
                    log::info!("armazenamento aberto em {}; app.db v{} → v{}", s.root().display(), report.from, report.to);
                    if let Some(b) = &report.backup {
                        log::info!("backup pré-migração: {}", b.display());
                    }
                    s
                })
                .map_err(|e| {
                    log::error!("falha ao abrir o armazenamento: {e}");
                    e.into()
                });
            let mut previous_version = None;
            if let Ok(s) = &storage {
                let debug = s.debug_logging();
                log::set_max_level(if debug { log::LevelFilter::Debug } else { log::LevelFilter::Info });
                let version = app.package_info().version.to_string();
                match s.note_app_version(&version) {
                    Ok(Some(prev)) => {
                        log::info!("app atualizado: {prev} → {version}");
                        previous_version = Some(prev);
                    }
                    Ok(None) => log::info!("Grimório de Bolso {version} aberto"),
                    Err(e) => log::warn!("não foi possível registrar a versão aberta: {e}"),
                }
                start_auto_backups(s.clone());
            }
            let log_dir = app.path().app_log_dir().ok();
            app.manage(AppState { storage, previous_version, log_dir });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_info,
            commands::profiles_list,
            commands::profile_create,
            commands::profile_update,
            commands::profile_set_archived,
            commands::profile_delete,
            commands::characters_list,
            commands::character_get,
            commands::character_save,
            commands::character_set_archived,
            commands::character_delete,
            commands::character_history,
            commands::preference_get,
            commands::preference_set,
            commands::portrait_import,
            commands::portrait_read,
            commands::profile_backup,
            commands::profile_restore,
            commands::export_write,
            commands::auto_backup_get,
            commands::auto_backup_set,
            commands::backup_now,
            commands::backups_list,
            commands::backup_verify,
            commands::pdf_write,
            commands::pdf_print,
            commands::library_list,
            commands::library_import,
            commands::library_update,
            commands::library_remove,
            commands::library_bytes,
            commands::library_save_pages,
            commands::library_page,
            commands::library_pages,
            commands::library_save_links,
            commands::library_find_link,
            commands::library_update_link,
            commands::library_search,
            commands::import_read,
            commands::portrait_save_data,
            commands::roll_add,
            commands::rolls_list,
            commands::rolls_clear,
            commands::diagnostics_run,
            commands::diagnostics_set_debug,
            commands::logs_tail,
            commands::log_write,
            commands::update_check,
            commands::update_install,
            commands::perf_ready,
            commands::portraits_orphans,
            commands::portraits_clean,
            commands::ocr_status,
            commands::ocr_page,
            commands::library_save_ocr_page,
            commands::library_save_content,
            commands::library_content,
            commands::library_set_content_status,
            commands::protection_status,
            commands::protection_enable,
            commands::protection_unlock,
            commands::protection_recover,
            commands::protection_lock,
            commands::protection_change,
            commands::protection_new_recovery,
            commands::protection_disable,
        ])
        .run(tauri::generate_context!())
        .expect("falha ao iniciar o Grimório de Bolso");
}

/// Backup automático em segundo plano (prompt mestre §20): confere 2 min depois de abrir e depois a
/// cada 15 min; cada perfil só faz backup no intervalo dele e se algo mudou.
fn start_auto_backups(storage: storage::Storage) {
    std::thread::Builder::new()
        .name("backup-automatico".into())
        .spawn(move || {
            std::thread::sleep(std::time::Duration::from_secs(120));
            loop {
                for (profile, result) in storage.run_due_auto_backups(storage::now_ms()) {
                    match result {
                        Ok(r) => {
                            if let Some(local) = &r.local {
                                log::info!("backup automático do perfil {profile}: {}", local.folder);
                            }
                            if let Some(e) = &r.extra_error {
                                log::warn!("backup automático do perfil {profile}: {e}");
                            }
                        }
                        Err(e) => log::error!("backup automático do perfil {profile} falhou: {e}"),
                    }
                }
                std::thread::sleep(std::time::Duration::from_secs(15 * 60));
            }
        })
        .map_err(|e| log::error!("não foi possível iniciar o backup automático: {e}"))
        .ok();
}

