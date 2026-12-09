//! Tela "Preparando…" da primeira abertura no Windows (pendência B-24).
//!
//! Na primeira abertura num computador, o WebView2 leva alguns segundos preparando a pasta dele
//! (medido no M31: ~7 s de 8,3 s) antes de conseguir mostrar qualquer página — uma tela em HTML só
//! apareceria no fim. Por isso esta tela é desenhada pelo próprio Windows (GDI), numa janela simples
//! com linha de execução própria. Ela só aparece se a interface não ficar pronta em meio segundo (nas
//! aberturas normais, ~1 s, quase nunca aparece) e fecha quando a página do app termina de carregar.

use std::sync::atomic::{AtomicBool, AtomicIsize, Ordering};
use std::time::Duration;

use windows::core::{w, PCWSTR};
use windows::Win32::Foundation::{COLORREF, HINSTANCE, HWND, LPARAM, LRESULT, RECT, WPARAM};
use windows::Win32::Graphics::Gdi::{
    BeginPaint, CreateFontW, CreateSolidBrush, DeleteObject, DrawTextW, EndPaint, FillRect, SelectObject,
    SetBkMode, SetTextColor, CLEARTYPE_QUALITY, CLIP_DEFAULT_PRECIS, DEFAULT_CHARSET, DT_CENTER, DT_WORDBREAK,
    FW_NORMAL, FW_SEMIBOLD, OUT_DEFAULT_PRECIS, PAINTSTRUCT, TRANSPARENT,
};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::WindowsAndMessaging::{
    CreateWindowExW, DefWindowProcW, DestroyWindow, DispatchMessageW, GetClientRect, GetMessageW,
    GetSystemMetrics, LoadCursorW, PostMessageW, PostQuitMessage, RegisterClassW, TranslateMessage, IDC_ARROW,
    MSG, SM_CXSCREEN, SM_CYSCREEN, WINDOW_EX_STYLE, WM_CLOSE, WM_DESTROY, WM_PAINT, WNDCLASSW, WS_BORDER,
    WS_POPUP, WS_VISIBLE,
};

/// A interface já carregou (a tela não deve mais aparecer).
static READY: AtomicBool = AtomicBool::new(false);
/// Janela da tela, quando aberta (0 = nenhuma).
static WINDOW: AtomicIsize = AtomicIsize::new(0);

const WIDTH: i32 = 460;
const HEIGHT: i32 = 170;
/// Cores no formato do Windows (0x00BBGGRR): fundo escuro, título dourado, texto claro.
const BACKGROUND: COLORREF = COLORREF(0x0016_1A1D);
const TITLE: COLORREF = COLORREF(0x007A_D2F0);
const TEXT: COLORREF = COLORREF(0x00D4_E2E8);

/// Começa a contar: se a interface não ficar pronta em meio segundo, mostra a tela.
pub fn start() {
    std::thread::spawn(|| {
        std::thread::sleep(Duration::from_millis(500));
        if READY.load(Ordering::SeqCst) {
            return;
        }
        if let Err(e) = unsafe { show() } {
            log::warn!("tela de abertura indisponível: {e}");
        }
    });
}

/// A interface carregou: fecha a tela (ou impede que ela apareça).
pub fn close() {
    READY.store(true, Ordering::SeqCst);
    let raw = WINDOW.swap(0, Ordering::SeqCst);
    if raw != 0 {
        let _ = unsafe { PostMessageW(Some(HWND(raw as *mut _)), WM_CLOSE, WPARAM(0), LPARAM(0)) };
    }
}

unsafe fn show() -> windows::core::Result<()> {
    let instance: HINSTANCE = unsafe { GetModuleHandleW(PCWSTR::null())? }.into();
    let class = WNDCLASSW {
        lpfnWndProc: Some(window_proc),
        hInstance: instance,
        hCursor: unsafe { LoadCursorW(None, IDC_ARROW)? },
        lpszClassName: w!("DndCompanionSplash"),
        ..Default::default()
    };
    unsafe { RegisterClassW(&class) };
    let (sw, sh) = unsafe { (GetSystemMetrics(SM_CXSCREEN), GetSystemMetrics(SM_CYSCREEN)) };
    let hwnd = unsafe {
        CreateWindowExW(
            WINDOW_EX_STYLE::default(),
            w!("DndCompanionSplash"),
            w!("Grimório de Bolso — Preparando…"),
            WS_POPUP | WS_BORDER | WS_VISIBLE,
            (sw - WIDTH) / 2,
            (sh - HEIGHT) / 2,
            WIDTH,
            HEIGHT,
            None,
            None,
            Some(instance),
            None,
        )?
    };
    WINDOW.store(hwnd.0 as isize, Ordering::SeqCst);
    // A interface pode ter ficado pronta enquanto a janela era criada.
    if READY.load(Ordering::SeqCst) {
        close();
    }
    let mut msg = MSG::default();
    while unsafe { GetMessageW(&mut msg, None, 0, 0) }.as_bool() {
        unsafe {
            let _ = TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
    }
    Ok(())
}

unsafe extern "system" fn window_proc(hwnd: HWND, msg: u32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    match msg {
        WM_PAINT => {
            unsafe { paint(hwnd) };
            LRESULT(0)
        }
        WM_CLOSE => {
            let _ = unsafe { DestroyWindow(hwnd) };
            LRESULT(0)
        }
        WM_DESTROY => {
            unsafe { PostQuitMessage(0) };
            LRESULT(0)
        }
        _ => unsafe { DefWindowProcW(hwnd, msg, wparam, lparam) },
    }
}

unsafe fn paint(hwnd: HWND) {
    let mut ps = PAINTSTRUCT::default();
    let hdc = unsafe { BeginPaint(hwnd, &mut ps) };
    let mut rect = RECT::default();
    let _ = unsafe { GetClientRect(hwnd, &mut rect) };
    unsafe {
        let brush = CreateSolidBrush(BACKGROUND);
        FillRect(hdc, &rect, brush);
        let _ = DeleteObject(brush.into());
        SetBkMode(hdc, TRANSPARENT);
    }
    let font = |size: i32, weight: i32| unsafe {
        CreateFontW(
            size,
            0,
            0,
            0,
            weight,
            0,
            0,
            0,
            DEFAULT_CHARSET,
            OUT_DEFAULT_PRECIS,
            CLIP_DEFAULT_PRECIS,
            CLEARTYPE_QUALITY,
            0,
            w!("Segoe UI"),
        )
    };
    let lines: [(&str, i32, i32, COLORREF, i32); 3] = [
        ("Grimório de Bolso", 30, FW_SEMIBOLD.0 as i32, TITLE, 30),
        ("Preparando o aplicativo…", 20, FW_NORMAL.0 as i32, TEXT, 76),
        ("A primeira abertura neste computador leva alguns segundos.", 16, FW_NORMAL.0 as i32, TEXT, 108),
    ];
    for (text, size, weight, color, top) in lines {
        let f = font(size, weight);
        unsafe {
            let old = SelectObject(hdc, f.into());
            SetTextColor(hdc, color);
            let mut r = RECT { left: 16, top, right: rect.right - 16, bottom: rect.bottom };
            let mut wide: Vec<u16> = text.encode_utf16().collect();
            DrawTextW(hdc, &mut wide, &mut r, DT_CENTER | DT_WORDBREAK);
            SelectObject(hdc, old);
            let _ = DeleteObject(f.into());
        }
    }
    let _ = unsafe { EndPaint(hwnd, &ps) };
}
