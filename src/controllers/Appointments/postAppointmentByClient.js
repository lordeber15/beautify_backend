const { Appointment, Client, Service, Profesional } = require("../../db.js");
const sendMailOnAppointment = require("../../config-email/sendMailOnAppointment.js");

const createAppointment = async (
  profesionalId,
  clientId,
  serviceId,
  date,
  hour,
  paid,
  transaction
) => {
  const professional = await Profesional.findByPk(profesionalId, { transaction });
  const client = await Client.findByPk(clientId, { transaction });
  const service = await Service.findByPk(serviceId, { transaction });

  const appointment = await Appointment.create(
    {
      paid,
      date,
      hour,
      ProfesionalId: professional.id,
      ClientId: client.id,
      ServiceId: service.id,
    },
    { transaction }
  );

  await sendMailOnAppointment(
    client.fullName,
    service.dataValues,
    appointment,
    professional.fullname,
    client.email
  );
  return appointment;
};

module.exports = { createAppointment };
