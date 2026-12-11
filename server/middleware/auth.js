const { authClient, createUserClient } = require("../config/supabase");

module.exports = async function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please log in first." });

  try {
    const { data, error } = await authClient.auth.getUser(token);
    if (error && (error.status === 401 || error.status === 403)) {
      return res.status(401).json({ message: "Your session is invalid. Please log in again." });
    }
    if (error) return next(error);
    if (!data.user) return res.status(401).json({ message: "Your session is invalid. Please log in again." });
    req.user = {
      id: data.user.id,
      name: data.user.user_metadata?.name || "",
      email: data.user.email || ""
    };
    req.supabase = createUserClient(token);
    next();
  } catch (error) {
    next(error);
  }
};
