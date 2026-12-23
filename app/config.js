// Địa chỉ máy chủ: chạy thử trên máy này thì dùng /api (dữ liệu giả), còn lại là Google Apps Script "CAMI App".
window.CAMI_API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '/api' : 'https://script.google.com/macros/s/AKfycbzN43vqHCheDOqyC1rlw_bk2S2w7Om_cm7fWL1KXB3d2gOTBY8MUe7FISk3OMwoj4CW/exec';
