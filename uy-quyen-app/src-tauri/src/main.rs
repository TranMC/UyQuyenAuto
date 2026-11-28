// Ẩn hoàn toàn cửa sổ CMD trên Windows khi chạy bản release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::path::PathBuf;

fn profiles_file_path() -> Result<PathBuf, String> {
    let exe_path = std::env::current_exe().map_err(|e| e.to_string())?;
    let exe_dir = exe_path
        .parent()
        .ok_or_else(|| "Không xác định được thư mục chứa ứng dụng".to_string())?;
    Ok(exe_dir.join("profiles.json"))
}

#[tauri::command]
fn load_profiles_file() -> Result<Option<String>, String> {
    let path = profiles_file_path()?;
    if !path.exists() {
        return Ok(None);
    }
    let content = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    Ok(Some(content))
}

#[tauri::command]
fn save_profiles_file(content: String) -> Result<String, String> {
    let path = profiles_file_path()?;
    fs::write(&path, content).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            load_profiles_file,
            save_profiles_file
        ])
        .run(tauri::generate_context!())
        .expect("Lỗi khi khởi chạy ứng dụng Tạo Giấy Ủy Quyền");
}
