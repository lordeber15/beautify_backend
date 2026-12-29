const nodemailer = require("nodemailer");

// Llamar a la función `mail` y pasar `mailOptions` como argumento
const sendMail = async (toSend) => {
  // MAIL_ENABLED=false evita enviar correos (p. ej. durante la carga de datos de prueba)
  if (process.env.MAIL_ENABLED === "false") return;
  const { MAIL_SERVICE, MAIL_USER, MAIL_PASSWORD } = process.env;
  if (!MAIL_USER || !MAIL_PASSWORD) {
    console.log("Correo no enviado: faltan MAIL_USER o MAIL_PASSWORD");
    return;
  }
  try {
    const transporter = nodemailer.createTransport({
      service: MAIL_SERVICE || "hotmail",
      auth: {
        user: MAIL_USER,
        pass: MAIL_PASSWORD,
      },
    });

    const info = await transporter.sendMail({
      from: `Beautify <${MAIL_USER}>`,
      to: toSend.to,
      subject: toSend.subject,
      html: toSend.html,
    });
  } catch (error) {
    console.log(error.message);
  }
};

module.exports = sendMail;
