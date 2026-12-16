const ALLOWED_ORIGIN = "https://cloudflare-contact-pages.geta1972.workers.dev";

function jsonResponse(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Content-Type": "application/json"
    }
  });
}

export default {
  async fetch(request, env) {

    const origin = request.headers.get("Origin");

    // 許可したPages以外からのアクセスを拒否
    if (origin !== ALLOWED_ORIGIN) {
      return new Response("Forbidden", { status: 403 });
    }

    // CORSプリフライト対応
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    if (request.method !== "POST") {
      return jsonResponse(
        { error: "Method Not Allowed" },
        405
      );
    }

    try {
      const data = await request.json();

      const name = String(data.name || "").trim();
      const email = String(data.email || "").trim();
      const message = String(data.message || "").trim();

      // 入力チェック
      if (!name || !email || !message) {
        return jsonResponse(
          { error: "入力されていない項目があります" },
          400
        );
      }

      if (
        name.length > 100 ||
        email.length > 254 ||
        message.length > 5000
      ) {
        return jsonResponse(
          { error: "入力文字数が上限を超えています" },
          400
        );
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse(
          { error: "メールアドレスが正しくありません" },
          400
        );
      }

      // D1に問い合わせ内容を登録
      await env.DB.prepare(`
        INSERT INTO inquiries (name, email, message)
        VALUES (?, ?, ?)
      `).bind(name, email, message).run();

      return jsonResponse({
        success: true,
        message: "問い合わせを受け付けました"
      });

    } catch (error) {
      return jsonResponse(
        { error: "サーバー処理でエラーが発生しました" },
        500
      );
    }
  }
};