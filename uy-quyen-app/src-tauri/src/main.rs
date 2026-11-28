// Ẩn hoàn toàn cửa sổ CMD trên Windows khi chạy bản release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .run(tauri::generate_context!())
        .expect("Lỗi khi khởi chạy ứng dụng Tạo Giấy Ủy Quyền");
}
