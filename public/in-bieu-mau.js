// Trang in biểu mẫu (biên bản giao nhận, bảng kê nguồn gốc, phiếu theo dõi lô): nút "In ra giấy" mở hộp in của máy.
(function () {
  var b = document.getElementById('inNgay');
  if (b) b.addEventListener('click', function () { window.print(); });
})();
