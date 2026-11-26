/*
  Формы записи (блок «Запись» и окно «Запись в клинику»): маска телефона,
  проверка полей, сообщение «Спасибо».
  ОТПРАВКА: сейчас данные не уходят на сервер — подключите обработчик Битрикса
  в функции sendBooking (fetch на ajax-скрипт или компонент формы).
*/

import { $, $$ } from "../utils/dom.js";
import { initPhoneMask } from "../utils/phone-mask.js";
import { validateBooking } from "../validate/form-validation.js";
import { showToast } from "./toast.js";

async function sendBooking(form) {
  // Пример для Битрикса:
  // const response = await fetch("/local/ajax/booking.php", { method: "POST", body: new FormData(form) });
  // if (!response.ok) throw new Error("Ошибка отправки");
  return Promise.resolve(new FormData(form));
}

function markErrors(form, errors) {
  form.querySelectorAll(".is-error").forEach((el) => el.classList.remove("is-error"));
  errors.forEach(({ field }) => {
    const box = field.closest(".form__control") || field.closest(".form__agree");
    box?.classList.add("is-error");
  });
}

export function initBookingForm() {
  $$("[data-booking-form]").forEach(initForm);
}

function initForm(form) {
  const phone = $("[data-phone-mask]", form);
  if (phone) initPhoneMask(phone);

  form.addEventListener("input", (e) => {
    e.target.closest(".form__control, .form__agree")?.classList.remove("is-error");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errors = validateBooking(form);
    markErrors(form, errors);

    if (errors.length) {
      showToast("Заполните <b>имя</b>, <b>телефон</b> и подтвердите согласие");
      errors[0].field.focus();
      return;
    }

    try {
      await sendBooking(form);
      form.classList.add("is-sent");
      showToast(`Заявка принята — <b>${form.elements.name.value.trim()}</b>, мы перезвоним`);
    } catch {
      showToast("Не удалось отправить заявку. Позвоните нам: <b>8 800 987-66-56</b>");
    }
  });
}
