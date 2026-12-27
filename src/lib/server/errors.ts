/** Lỗi có câu báo cho người dùng. Các lỗi khác chỉ hiện câu chung, chi tiết in ra cửa sổ dòng lệnh. */
export class UserError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "UserError";
    this.status = status;
  }
}
