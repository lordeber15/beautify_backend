const { conn, Appointment, Service, Client } = require("../../db.js");

const deleteAppointment = (appointmentId) =>
  conn.transaction(async (transaction) => {
    const appointment = await Appointment.findByPk(appointmentId, {
      lock: true,
      transaction,
    });
    if (!appointment) throw new Error("Appointment not found");

    if (appointment.paid) {
      const service = await Service.findByPk(appointment.ServiceId, { transaction });
      const client = await Client.findByPk(appointment.ClientId, {
        lock: true,
        transaction,
      });
      await client.update(
        { balance: (client.balance || 0) - Number(service.price) },
        { transaction }
      );
    }
    await appointment.destroy({ transaction });
    return { message: "Cita eliminada correctamente" };
  });

module.exports = deleteAppointment;
