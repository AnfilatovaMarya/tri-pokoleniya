/*
  Проверка полей формы записи.
  Возвращает список ошибок; подсветку делает booking-form.js.
*/

export function validateBooking(form) {
  const errors = [];

  const name = form.elements.name;
  if (!name.value.trim()) errors.push({ field: name, message: "Укажите имя" });

  const phone = form.elements.phone;
  if (phone.value.replace(/\D/g, "").length < 11) {
    errors.push({ field: phone, message: "Укажите телефон полностью" });
  }

  const agree = form.elements.agree;
  if (!agree.checked) errors.push({ field: agree, message: "Нужно согласие на обработку данных" });

  return errors;
}
