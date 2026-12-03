//Esse arquivo previne o erro relacionado às notificações no navegador, já que ele não tem suporte a notificação

export const supportsReminders = false;

async function unavailable() {
  throw new Error('Abra o projeto no Expo Go para receber lembretes no celular.');
}

export {
  unavailable as clearReminders,
  unavailable as requestReminderPermission,
  unavailable as scheduleReminders,
};
