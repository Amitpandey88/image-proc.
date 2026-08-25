export class ApiResponse {
  static success(resOrData, maybeData, statusCode = 200) {
    if (resOrData && typeof resOrData.status === "function") {
      return resOrData.status(statusCode).json({
        success: true,
        data: maybeData,
      });
    }
    return {
      success: true,
      data: resOrData,
    };
  }

  static created(resOrData, maybeData) {
    if (resOrData && typeof resOrData.status === "function") {
      return this.success(resOrData, maybeData, 201);
    }
    return {
      success: true,
      data: resOrData,
    };
  }

  static noContent(res) {
    if (res && typeof res.status === "function") {
      return res.status(204).end();
    }
    return null;
  }
}
