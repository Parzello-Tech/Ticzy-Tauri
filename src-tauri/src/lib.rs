use std::io::{Read, Write};
use std::net::TcpListener;
use std::time::Duration;
use tauri::{Emitter, Manager};

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn save_export_file(path: String, content: String) -> Result<(), String> {
    std::fs::write(&path, content.as_bytes()).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_binary_file(path: String, data: Vec<u8>) -> Result<(), String> {
    std::fs::write(&path, &data).map_err(|e| e.to_string())
}

#[derive(Clone, serde::Serialize)]
struct OAuthCallbackPayload {
    query: String,
    hash: String,
}

fn send_http_response(mut stream: std::net::TcpStream, status: &str, content_type: &str, body: &str) {
    let response = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {content_type}; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = stream.write_all(response.as_bytes());
    let _ = stream.flush();
}

#[cfg(desktop)]
fn focus_main_window(app: &tauri::AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

#[cfg(not(desktop))]
fn focus_main_window(_app: &tauri::AppHandle) {}

fn read_http_request(stream: &mut std::net::TcpStream) -> Option<String> {
    let mut data = Vec::with_capacity(4096);
    let mut chunk = [0u8; 4096];
    let mut header_end = None;
    let mut content_length: usize = 0;

    loop {
        match stream.read(&mut chunk) {
            Ok(0) => break,
            Ok(n) => {
                data.extend_from_slice(&chunk[..n]);
                if header_end.is_none() {
                    if let Some(pos) = data.windows(4).position(|w| w == b"\r\n\r\n") {
                        header_end = Some(pos + 4);
                        let headers_str = String::from_utf8_lossy(&data[..pos]);
                        for line in headers_str.lines() {
                            if let Some((k, v)) = line.split_once(':') {
                                if k.trim().eq_ignore_ascii_case("content-length") {
                                    content_length = v.trim().parse::<usize>().unwrap_or(0);
                                }
                            }
                        }
                    }
                }
                if let Some(end) = header_end {
                    if data.len() >= end + content_length {
                        break;
                    }
                }
                if data.len() > 65536 {
                    break;
                }
            }
            Err(_) => break,
        }
    }

    if data.is_empty() {
        None
    } else {
        Some(String::from_utf8_lossy(&data).into_owned())
    }
}

#[tauri::command]
fn start_oauth_loopback(app: tauri::AppHandle) -> Result<String, String> {
    let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let redirect_url = format!("http://127.0.0.1:{port}/auth/callback");

    std::thread::spawn(move || {
        let _ = listener.set_nonblocking(false);
        let deadline = std::time::Instant::now() + Duration::from_secs(180);

        while std::time::Instant::now() < deadline {
            let Ok((mut stream, _)) = listener.accept() else {
                break;
            };
            let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));

            let Some(req) = read_http_request(&mut stream) else {
                continue;
            };
            let first_line = req.lines().next().unwrap_or("");
            let mut parts = first_line.split_whitespace();
            let method = parts.next().unwrap_or("");
            let target = parts.next().unwrap_or("");

            if method == "GET" && target.starts_with("/auth/callback") {
                let query = target.split_once('?').map(|(_, q)| q).unwrap_or("").to_string();
                let has_code_or_error = query.contains("code=") || query.contains("error=");

                if has_code_or_error {
                    let html = r#"<!doctype html><html><head><meta charset="utf-8"><title>Ticzy Login</title><style>body{font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#0f172a;color:#f8fafc;margin:0}div{text-align:center;padding:24px}</style></head><body><div><h2>Login berhasil</h2><p>Silakan tutup tab ini dan kembali ke aplikasi Ticzy.</p></div></body></html>"#;
                    send_http_response(stream, "200 OK", "text/html", html);
                    let _ = app.emit(
                        "ticzy-oauth-callback",
                        OAuthCallbackPayload {
                            query,
                            hash: String::new(),
                        },
                    );
                    focus_main_window(&app);
                    break;
                }

                // Implicit flow sends tokens in URL #hash; forward via GET query + POST body fallback
                let html = r#"<!doctype html><html><head><meta charset="utf-8"><title>Ticzy Login</title><style>body{font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#0f172a;color:#f8fafc;margin:0}div{text-align:center;padding:24px}</style></head><body><div><h2 id="msg">Memproses login...</h2><p>Anda dapat menutup tab ini setelah selesai.</p></div><script>var h=(window.location.hash||'').replace(/^#/,'');fetch('/auth/token?'+h,{method:'POST',body:h}).then(function(){document.getElementById('msg').textContent='Login berhasil! Silakan kembali ke aplikasi Ticzy.';});</script></body></html>"#;
                send_http_response(stream, "200 OK", "text/html", html);
                continue;
            }

            if target.starts_with("/auth/token") {
                let query_hash = target.split_once('?').map(|(_, q)| q).unwrap_or("").trim().to_string();
                let body_hash = req.split_once("\r\n\r\n").map(|(_, b)| b).unwrap_or("").trim().to_string();
                let hash = if !query_hash.is_empty() { query_hash } else { body_hash };
                send_http_response(stream, "200 OK", "text/plain", "ok");
                let _ = app.emit(
                    "ticzy-oauth-callback",
                    OAuthCallbackPayload {
                        query: String::new(),
                        hash,
                    },
                );
                focus_main_window(&app);
                break;
            }

            send_http_response(stream, "404 Not Found", "text/plain", "Not Found");
        }
    });

    Ok(redirect_url)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            greet,
            save_export_file,
            save_binary_file,
            start_oauth_loopback
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
