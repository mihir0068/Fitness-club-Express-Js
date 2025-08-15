export default class ApiResponse {
  constructor(message, status, data = null, token = null, refreshToken = null) {
    this.timestamp = new Date().toISOString();
    this.message = message;
    this.status = status;
    if (data !== null) this.data = data;
    if (token !== null) this.token = token;
    if (refreshToken !== null) this.refreshToken = refreshToken;
  }

  static success(message, data) {
    return new ApiResponse(message, 200, data);
  }

  static error(message, status) {
    return new ApiResponse(message, status);
  }

  static successWithToken(message, data, token, refreshToken) {
    return new ApiResponse(message, 200, data, token, refreshToken);
  }
}
