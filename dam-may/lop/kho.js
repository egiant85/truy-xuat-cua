// Chỗ giữ kho lưu trữ của đối tượng đang chạy: lớp thay node:sqlite và node:fs cùng dùng.
let kho = null;
export const datKho = (storage) => { kho = storage; };
export const layKho = () => {
  if (!kho) throw new Error('Kho lưu trữ chưa sẵn sàng.');
  return kho;
};
