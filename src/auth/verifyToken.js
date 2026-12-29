const { createRemoteJWKSet, jwtVerify } = require("jose");

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "beautify-386112";
const JWKS = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
  )
);

//* verifica firma, emisor, audiencia y caducidad del ID token de Firebase
const verifyToken = async (token) => {
  const { payload } = await jwtVerify(token, JWKS, {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${PROJECT_ID}`,
    audience: PROJECT_ID,
    requiredClaims: ["sub", "exp", "iat"],
  });
  return payload;
};

module.exports = verifyToken;
