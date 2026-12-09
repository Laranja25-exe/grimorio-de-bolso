//! Comandos expostos à interface. Camada fina: valida a disponibilidade do armazenamento,
//! delega para `storage` e converte erros em `{ code, message }`.

use serde::Serialize;
use tauri::State;

use crate::storage::characters::{CharacterEvent, CharacterRecord, CharacterSummary, SaveCharacter};
use crate::storage::error::ErrorPayload;
use crate::storage::profiles::Profile;
use crate::storage::Storage;

/// O armazenamento pode falhar ao iniciar (disco cheio, banco de versão mais nova…).
/// O erro fica guardado e é mostrado à interface — nunca escondido.
pub struct AppState {
    pub storage: std::result::Result<Storage, ErrorPayload>,
    /// Versão aberta antes desta, quando mudou (atualização instalada) — M30.
    pub previous_version: Option<String>,
    /// Pasta dos registros (logs), para o diagnóstico.
    pub log_dir: Option<std::path::PathBuf>,
}

type CmdResult<T> = std::result::Result<T, ErrorPayload>;

fn storage<'a>(state: &'a State<'_, AppState>) -> CmdResult<&'a Storage> {
    state.storage.as_ref().map_err(|e| ErrorPayload { code: e.code, message: e.message.clone() })
}

fn run<T>(r: crate::storage::Result<T>) -> CmdResult<T> {
    r.map_err(|e| {
        log::warn!("operação de armazenamento falhou: {} ({})", e, e.code());
        e.into()
    })
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: &'static str,
    pub version: &'static str,
    pub storage_ok: bool,
    pub storage_error: Option<String>,
    pub previous_version: Option<String>,
    pub os: &'static str,
    pub arch: &'static str,
}

#[tauri::command]
pub fn app_info(state: State<'_, AppState>) -> AppInfo {
    AppInfo {
        name: "Grimório de Bolso",
        version: env!("CARGO_PKG_VERSION"),
        storage_ok: state.storage.is_ok(),
        storage_error: state.storage.as_ref().err().map(|e| e.message.clone()),
        previous_version: state.previous_version.clone(),
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
    }
}

#[tauri::command]
pub fn profiles_list(state: State<'_, AppState>, include_archived: bool) -> CmdResult<Vec<Profile>> {
    run(storage(&state)?.list_profiles(include_archived))
}

#[tauri::command]
pub fn profile_create(state: State<'_, AppState>, name: String, avatar: Option<String>) -> CmdResult<Profile> {
    let p = run(storage(&state)?.create_profile(&name, avatar.as_deref()))?;
    log::info!("perfil criado: {}", p.id);
    Ok(p)
}

#[tauri::command]
pub fn profile_update(state: State<'_, AppState>, id: String, name: String, avatar: Option<String>) -> CmdResult<Profile> {
    run(storage(&state)?.update_profile(&id, &name, avatar.as_deref()))
}

#[tauri::command]
pub fn profile_set_archived(state: State<'_, AppState>, id: String, archived: bool) -> CmdResult<Profile> {
    run(storage(&state)?.set_profile_archived(&id, archived))
}

#[tauri::command]
pub fn profile_delete(state: State<'_, AppState>, id: String) -> CmdResult<()> {
    let trash = run(storage(&state)?.delete_profile(&id))?;
    log::info!("perfil {} excluído; dados movidos para {}", id, trash.display());
    Ok(())
}

#[tauri::command]
pub fn characters_list(
    state: State<'_, AppState>,
    profile_id: String,
    include_archived: bool,
) -> CmdResult<Vec<CharacterSummary>> {
    run(storage(&state)?.list_characters(&profile_id, include_archived))
}

#[tauri::command]
pub fn character_get(state: State<'_, AppState>, profile_id: String, id: String) -> CmdResult<CharacterRecord> {
    run(storage(&state)?.get_character(&profile_id, &id))
}

#[tauri::command]
pub fn character_save(
    state: State<'_, AppState>,
    profile_id: String,
    input: SaveCharacter,
    expected_revision: Option<i64>,
) -> CmdResult<CharacterRecord> {
    let record = run(storage(&state)?.save_character(&profile_id, &input, expected_revision))?;
    log::info!("personagem {} salvo (revisão {}, evento {})", record.meta.id, record.meta.revision, input.event_type);
    Ok(record)
}

#[tauri::command]
pub fn character_set_archived(
    state: State<'_, AppState>,
    profile_id: String,
    id: String,
    archived: bool,
) -> CmdResult<CharacterSummary> {
    run(storage(&state)?.set_character_archived(&profile_id, &id, archived))
}

#[tauri::command]
pub fn character_delete(state: State<'_, AppState>, profile_id: String, id: String) -> CmdResult<()> {
    run(storage(&state)?.delete_character(&profile_id, &id))?;
    log::info!("personagem {} excluído definitivamente", id);
    Ok(())
}

#[tauri::command]
pub fn character_history(state: State<'_, AppState>, profile_id: String, id: String) -> CmdResult<Vec<CharacterEvent>> {
    run(storage(&state)?.character_history(&profile_id, &id))
}

#[tauri::command]
pub fn preference_get(state: State<'_, AppState>, profile_id: String, key: String) -> CmdResult<Option<serde_json::Value>> {
    run(storage(&state)?.get_preference(&profile_id, &key))
}

#[tauri::command]
pub fn preference_set(state: State<'_, AppState>, profile_id: String, key: String, value: serde_json::Value) -> CmdResult<()> {
    run(storage(&state)?.set_preference(&profile_id, &key, &value))
}

#[tauri::command]
pub fn portrait_import(state: State<'_, AppState>, profile_id: String, source_path: String) -> CmdResult<String> {
    let name = run(storage(&state)?.import_portrait(&profile_id, std::path::Path::new(&source_path)))?;
    log::info!("retrato importado: {name}");
    Ok(name)
}

#[tauri::command]
pub fn portrait_read(state: State<'_, AppState>, profile_id: String, name: String) -> CmdResult<String> {
    run(storage(&state)?.read_portrait(&profile_id, &name))
}

#[tauri::command]
pub fn profile_backup(
    state: State<'_, AppState>,
    profile_id: String,
    dest_dir: String,
) -> CmdResult<crate::storage::backup::BackupReport> {
    let report = run(storage(&state)?.backup_profile(&profile_id, std::path::Path::new(&dest_dir)))?;
    log::info!("backup do perfil {profile_id} concluído e verificado: {} ({} arquivos)", report.folder, report.files);
    Ok(report)
}

#[tauri::command]
pub fn profile_restore(state: State<'_, AppState>, backup_dir: String) -> CmdResult<Profile> {
    let p = run(storage(&state)?.restore_profile(std::path::Path::new(&backup_dir)))?;
    log::info!("backup restaurado como novo perfil {}", p.id);
    Ok(p)
}

#[tauri::command]
pub fn export_write(state: State<'_, AppState>, path: String, contents: String) -> CmdResult<()> {
    run(storage(&state)?.write_export(std::path::Path::new(&path), &contents))
}

#[tauri::command]
pub fn pdf_write(state: State<'_, AppState>, path: String, data: String) -> CmdResult<()> {
    run(storage(&state)?.write_pdf(std::path::Path::new(&path), &data))
}

/// Grava a cópia para imprimir e abre no leitor de PDF padrão do Windows (onde fica o "Imprimir").
#[tauri::command]
pub fn pdf_print(state: State<'_, AppState>, name: String, data: String) -> CmdResult<()> {
    let path = run(storage(&state)?.write_print_copy(&name, &data))?;
    tauri_plugin_opener::open_path(&path, None::<&str>).map_err(|e| {
        log::warn!("não foi possível abrir o PDF para imprimir: {e}");
        ErrorPayload { code: "io", message: "não foi possível abrir o leitor de PDF".into() }
    })
}

// ───────────── Backup automático (M27) ─────────────

#[tauri::command]
pub fn auto_backup_get(
    state: State<'_, AppState>,
    profile_id: String,
) -> CmdResult<crate::storage::autobackup::AutoBackupSettings> {
    run(storage(&state)?.auto_backup_settings(&profile_id))
}

#[tauri::command]
pub fn auto_backup_set(
    state: State<'_, AppState>,
    profile_id: String,
    enabled: bool,
    interval_hours: i64,
    keep: i64,
    extra_dir: Option<String>,
) -> CmdResult<crate::storage::autobackup::AutoBackupSettings> {
    run(storage(&state)?.set_auto_backup_settings(&profile_id, enabled, interval_hours, keep, extra_dir.as_deref()))
}

/// "Fazer backup agora": backup local (e a cópia extra, se houver), mesmo sem mudança.
#[tauri::command]
pub fn backup_now(
    state: State<'_, AppState>,
    profile_id: String,
) -> CmdResult<crate::storage::autobackup::AutoRunReport> {
    run(storage(&state)?.run_auto_backup(&profile_id, crate::storage::now_ms(), true))
}

#[tauri::command]
pub fn backups_list(
    state: State<'_, AppState>,
    profile_id: String,
) -> CmdResult<Vec<crate::storage::autobackup::BackupEntry>> {
    run(storage(&state)?.list_backups(&profile_id))
}

#[tauri::command]
pub fn backup_verify(state: State<'_, AppState>, folder: String) -> CmdResult<crate::storage::backup::Manifest> {
    run(storage(&state)?.verify_backup(std::path::Path::new(&folder)))
}

// ───────────── Biblioteca de livros (M25) ─────────────

#[tauri::command]
pub fn library_list(state: State<'_, AppState>) -> CmdResult<Vec<crate::storage::library::Book>> {
    run(storage(&state)?.list_books())
}

#[tauri::command]
pub fn library_import(state: State<'_, AppState>, path: String) -> CmdResult<crate::storage::library::Book> {
    run(storage(&state)?.import_book(std::path::Path::new(&path)))
}

#[tauri::command]
pub fn library_update(
    state: State<'_, AppState>,
    id: String,
    title: String,
    edition: Option<String>,
    origin: String,
) -> CmdResult<crate::storage::library::Book> {
    run(storage(&state)?.update_book(&id, &title, edition.as_deref(), &origin))
}

#[tauri::command]
pub fn library_remove(state: State<'_, AppState>, id: String) -> CmdResult<()> {
    run(storage(&state)?.remove_book(&id))
}

/// Bytes do PDF da biblioteca, sem passar por JSON (um livro tem dezenas de MB).
#[tauri::command]
pub fn library_bytes(state: State<'_, AppState>, id: String) -> CmdResult<tauri::ipc::Response> {
    run(storage(&state)?.book_bytes(&id)).map(tauri::ipc::Response::new)
}

#[tauri::command]
pub fn library_save_pages(
    state: State<'_, AppState>,
    id: String,
    page_count: i64,
    pages: Vec<crate::storage::library::BookPage>,
) -> CmdResult<crate::storage::library::Book> {
    run(storage(&state)?.save_book_pages(&id, page_count, &pages))
}

#[tauri::command]
pub fn library_page(state: State<'_, AppState>, id: String, number: i64) -> CmdResult<crate::storage::library::BookPage> {
    run(storage(&state)?.book_page(&id, number))
}

#[tauri::command]
pub fn library_pages(state: State<'_, AppState>, id: String) -> CmdResult<Vec<crate::storage::library::BookPage>> {
    run(storage(&state)?.book_pages(&id))
}

#[tauri::command]
pub fn library_save_links(
    state: State<'_, AppState>,
    id: String,
    links: Vec<crate::storage::library::LinkIn>,
) -> CmdResult<crate::storage::library::LinkSaveReport> {
    run(storage(&state)?.save_book_links(&id, &links))
}

#[tauri::command]
pub fn library_find_link(
    state: State<'_, AppState>,
    edition: String,
    kind: String,
    key: String,
) -> CmdResult<Option<crate::storage::library::BookLink>> {
    run(storage(&state)?.find_book_link(&edition, &kind, &key))
}

#[tauri::command]
pub fn library_update_link(
    state: State<'_, AppState>,
    book_id: String,
    kind: String,
    key: String,
    text: String,
    status: String,
) -> CmdResult<()> {
    run(storage(&state)?.update_book_link(&book_id, &kind, &key, &text, &status))
}

#[tauri::command]
pub fn library_search(
    state: State<'_, AppState>,
    query: String,
    limit: i64,
) -> CmdResult<Vec<crate::storage::library::SearchHit>> {
    run(storage(&state)?.search_books(&query, limit))
}

#[tauri::command]
pub fn import_read(state: State<'_, AppState>, path: String) -> CmdResult<String> {
    run(storage(&state)?.read_import(std::path::Path::new(&path)))
}

#[tauri::command]
pub fn portrait_save_data(state: State<'_, AppState>, profile_id: String, data_url: String) -> CmdResult<String> {
    run(storage(&state)?.save_portrait_data(&profile_id, &data_url))
}

#[tauri::command]
pub fn roll_add(
    state: State<'_, AppState>,
    profile_id: String,
    character_id: Option<String>,
    private: bool,
    data: serde_json::Value,
) -> CmdResult<crate::storage::rolls::RollEntry> {
    run(storage(&state)?.add_roll(&profile_id, character_id.as_deref(), private, &data))
}

#[tauri::command]
pub fn rolls_list(
    state: State<'_, AppState>,
    profile_id: String,
    character_id: Option<String>,
    limit: i64,
) -> CmdResult<Vec<crate::storage::rolls::RollEntry>> {
    run(storage(&state)?.list_rolls(&profile_id, character_id.as_deref(), limit))
}

#[tauri::command]
pub fn rolls_clear(state: State<'_, AppState>, profile_id: String, character_id: Option<String>) -> CmdResult<usize> {
    let n = run(storage(&state)?.clear_rolls(&profile_id, character_id.as_deref()))?;
    log::info!("histórico de rolagens limpo ({n} registros)");
    Ok(n)
}

// ───────────────────────────── Diagnóstico (M30) ─────────────────────────────

#[tauri::command]
pub fn diagnostics_run(state: State<'_, AppState>) -> CmdResult<crate::storage::diagnostics::Diagnostics> {
    let d = run(storage(&state)?.diagnose())?;
    let problems = d.databases.iter().filter(|x| x.integrity != "ok" || x.foreign_key_problems != 0).count();
    log::info!("diagnóstico: {} bancos conferidos, {problems} com problema", d.databases.len());
    Ok(d)
}

/// Liga ou desliga a depuração ampliada: vale na hora e fica salva para as próximas aberturas.
#[tauri::command]
pub fn diagnostics_set_debug(state: State<'_, AppState>, on: bool) -> CmdResult<()> {
    run(storage(&state)?.set_debug_logging(on))?;
    log::set_max_level(if on { log::LevelFilter::Debug } else { log::LevelFilter::Info });
    log::info!("depuração ampliada {}", if on { "ligada" } else { "desligada" });
    Ok(())
}

#[tauri::command]
pub fn logs_tail(state: State<'_, AppState>, lines: usize) -> Vec<String> {
    state
        .log_dir
        .as_deref()
        .map(|d| crate::storage::diagnostics::read_log_tail(d, lines.clamp(1, 2000)))
        .unwrap_or_default()
}

/// Registro vindo da interface (erros inesperados da tela). Mensagem limitada e censurada.
#[tauri::command]
pub fn log_write(level: String, message: String) {
    let msg: String = message.chars().take(2000).collect();
    match level.as_str() {
        "error" => log::error!(target: "interface", "{msg}"),
        "warn" => log::warn!(target: "interface", "{msg}"),
        "debug" => log::debug!(target: "interface", "{msg}"),
        _ => log::info!(target: "interface", "{msg}"),
    }
}

// ───────────────────────────── Atualização manual (M30) ─────────────────────────────

#[tauri::command]
pub fn update_check(app: tauri::AppHandle, path: String) -> CmdResult<crate::update::InstallerCheck> {
    let version = app.package_info().version.to_string();
    let c = crate::update::check_installer(std::path::Path::new(&path), &version, crate::update::PUBLIC_KEY)
        .map_err(|e| ErrorPayload::from(crate::storage::StorageError::Io(e)))?;
    log::info!(
        "instalador conferido: {} (versão {:?}, assinatura {}, {})",
        c.file_name,
        c.version,
        c.signature,
        c.comparison
    );
    Ok(c)
}

/// Confere de novo, faz backup de todos os perfis, abre o instalador e fecha o app.
#[tauri::command]
pub fn update_install(app: tauri::AppHandle, state: State<'_, AppState>, path: String) -> CmdResult<usize> {
    let version = app.package_info().version.to_string();
    let file = std::path::Path::new(&path);
    let c = crate::update::check_installer(file, &version, crate::update::PUBLIC_KEY)
        .map_err(|e| ErrorPayload::from(crate::storage::StorageError::Io(e)))?;
    if !c.installable() {
        log::warn!("instalação recusada: assinatura {}, {}", c.signature, c.comparison);
        return Err(crate::storage::StorageError::Invalid(format!(
            "instalador não pode ser usado (assinatura {}, versão {})",
            c.signature, c.comparison
        ))
        .into());
    }
    let profiles = run(crate::update::backup_all_profiles(storage(&state)?))?;
    log::info!("backup de {profiles} perfis feito antes de atualizar para {:?}", c.version);
    std::process::Command::new(file).spawn().map_err(|e| {
        log::error!("não foi possível abrir o instalador: {e}");
        ErrorPayload::from(crate::storage::StorageError::Io(e))
    })?;
    log::info!("instalador aberto; fechando o app para a atualização");
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(800));
        app.exit(0);
    });
    Ok(profiles)
}

// ───────────────────────────── Medição de desempenho (M31) ─────────────────────────────

/// Chamado pela interface quando a primeira tela está pronta. Só faz algo no **modo de medição**
/// (variável de ambiente `DNDC_PERF_OUT`, usada pelo CI no Windows): grava os tempos em JSON e
/// fecha o app depois de `DNDC_PERF_HOLD_MS` (padrão 10 s), para a memória ser medida em repouso.
#[tauri::command]
pub fn perf_ready(app: tauri::AppHandle, frontend_ms: f64) {
    let Ok(out) = std::env::var("DNDC_PERF_OUT") else { return };
    let uptime_ms = crate::STARTED.get().map(|s| s.elapsed().as_secs_f64() * 1000.0).unwrap_or(-1.0);
    let report = serde_json::json!({
        "version": app.package_info().version.to_string(),
        "processToReadyMs": uptime_ms.round(),
        "webviewToReadyMs": frontend_ms.round(),
        "os": std::env::consts::OS,
    });
    if let Err(e) = std::fs::write(&out, report.to_string()) {
        log::error!("medição: não foi possível gravar {out}: {e}");
    }
    log::info!("medição de desempenho: pronto em {uptime_ms:.0} ms desde o início do processo");
    let hold = std::env::var("DNDC_PERF_HOLD_MS").ok().and_then(|v| v.parse().ok()).unwrap_or(10_000u64);
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(hold));
        app.exit(0);
    });
}

// ───────────────────────────── Retratos sem uso (M31, B-09) ─────────────────────────────

#[tauri::command]
pub fn portraits_orphans(state: State<'_, AppState>) -> CmdResult<Vec<crate::storage::portraits::OrphanPortraits>> {
    run(storage(&state)?.orphan_portraits(crate::storage::now_ms()))
}

#[tauri::command]
pub fn portraits_clean(state: State<'_, AppState>) -> CmdResult<u64> {
    let n = run(storage(&state)?.clean_orphan_portraits(crate::storage::now_ms()))?;
    log::info!("{n} retratos sem uso movidos para a lixeira");
    Ok(n)
}

// ───────────────────────────── Reconhecimento de texto (M28) ─────────────────────────────

#[tauri::command]
pub fn ocr_status() -> crate::ocr::OcrStatus {
    crate::ocr::status()
}

/// Reconhece o texto de uma imagem de página (PNG em base64). Roda numa linha própria para não
/// travar a interface; o Windows faz o trabalho pesado.
#[tauri::command]
pub async fn ocr_page(png_base64: String) -> CmdResult<crate::ocr::OcrPage> {
    use base64::Engine;
    let png = base64::engine::general_purpose::STANDARD
        .decode(png_base64.as_bytes())
        .map_err(|_| ErrorPayload::from(crate::storage::StorageError::Invalid("imagem inválida".into())))?;
    if png.len() > 40 * 1024 * 1024 {
        return Err(crate::storage::StorageError::Invalid("imagem grande demais".into()).into());
    }
    tauri::async_runtime::spawn_blocking(move || crate::ocr::recognize(&png))
        .await
        .map_err(|e| ErrorPayload::from(crate::storage::StorageError::Invalid(e.to_string())))?
        .map_err(|e| {
            log::warn!("reconhecimento de texto falhou: {e}");
            ErrorPayload::from(crate::storage::StorageError::Invalid(format!("reconhecimento de texto: {e}")))
        })
}

#[tauri::command]
pub fn library_save_ocr_page(
    state: State<'_, AppState>,
    id: String,
    number: i64,
    text: String,
) -> CmdResult<crate::storage::library::Book> {
    run(storage(&state)?.save_ocr_page(&id, number, &text))
}

// ───────────────────────────── Conteúdo dos livros (M33) ─────────────────────────────

#[tauri::command]
pub fn library_save_content(
    state: State<'_, AppState>,
    id: String,
    items: Vec<crate::storage::library::ContentIn>,
) -> CmdResult<crate::storage::library::LinkSaveReport> {
    run(storage(&state)?.save_book_content(&id, &items))
}

#[tauri::command]
pub fn library_content(state: State<'_, AppState>, edition: String) -> CmdResult<Vec<crate::storage::library::BookContent>> {
    run(storage(&state)?.book_content(&edition))
}

#[tauri::command]
pub fn library_set_content_status(
    state: State<'_, AppState>,
    id: String,
    kind: String,
    entity_id: String,
    status: String,
) -> CmdResult<()> {
    run(storage(&state)?.set_book_content_status(&id, &kind, &entity_id, &status))
}

// ───────────── M32: proteção dos dados do perfil ─────────────
// Os segredos chegam aqui e vão direto para o Argon2; nunca são registrados nem guardados.
// `async`: derivar a chave leva ~0,5 s e não pode travar a janela.

use crate::storage::protection::{ProtectionStatus, RecoveryCode, SecretKind};

#[tauri::command(async)]
pub fn protection_status(state: State<'_, AppState>, profile_id: String) -> CmdResult<ProtectionStatus> {
    run(storage(&state)?.protection_status(&profile_id))
}

#[tauri::command(async)]
pub fn protection_enable(
    state: State<'_, AppState>,
    profile_id: String,
    kind: SecretKind,
    secret: String,
) -> CmdResult<RecoveryCode> {
    run(storage(&state)?.protection_enable(&profile_id, kind, &secret))
}

#[tauri::command(async)]
pub fn protection_unlock(state: State<'_, AppState>, profile_id: String, secret: String) -> CmdResult<ProtectionStatus> {
    run(storage(&state)?.protection_unlock(&profile_id, &secret))
}

#[tauri::command(async)]
pub fn protection_recover(
    state: State<'_, AppState>,
    profile_id: String,
    code: String,
    kind: SecretKind,
    new_secret: String,
) -> CmdResult<ProtectionStatus> {
    run(storage(&state)?.protection_recover(&profile_id, &code, kind, &new_secret))
}

#[tauri::command]
pub fn protection_lock(state: State<'_, AppState>, profile_id: String) -> CmdResult<()> {
    run(storage(&state)?.protection_lock(&profile_id))
}

#[tauri::command(async)]
pub fn protection_change(
    state: State<'_, AppState>,
    profile_id: String,
    current: String,
    kind: SecretKind,
    new_secret: String,
) -> CmdResult<()> {
    run(storage(&state)?.protection_change(&profile_id, &current, kind, &new_secret))
}

#[tauri::command(async)]
pub fn protection_new_recovery(state: State<'_, AppState>, profile_id: String, current: String) -> CmdResult<RecoveryCode> {
    run(storage(&state)?.protection_new_recovery(&profile_id, &current))
}

#[tauri::command(async)]
pub fn protection_disable(state: State<'_, AppState>, profile_id: String, current: String) -> CmdResult<()> {
    run(storage(&state)?.protection_disable(&profile_id, &current))
}
