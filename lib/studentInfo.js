// Сурагчийн бүртгэлийн маягтыг шалгах дүрэм.
// Сервер (app/onboarding/actions.js) ашигладаг. Хөтөч дээрх шалгалтыг
// тойрч болдог тул жинхэнэ шалгалт ҮРГЭЛЖ энд, сервер дээр хийгдэнэ.

// Утасны дугаарыг цэвэрлэнэ: "+976 9911-2233" → "99112233".
// Буруу бол null буцаана.
export function normalizePhone(raw) {
  let digits = String(raw || "").replace(/[\s\-()]/g, "");
  if (digits.startsWith("+976")) digits = digits.slice(4);
  else if (digits.startsWith("976") && digits.length === 11) digits = digits.slice(3);
  return /^\d{8}$/.test(digits) ? digits : null;
}

// Маягтын утгыг шалгаж { values } эсвэл { error } буцаана.
export function validateStudentInfo(formData) {
  const get = (k) => String(formData.get(k) || "").trim().replace(/\s+/g, " ");
  const values = {
    last_name: get("last_name"),
    first_name: get("first_name"),
    school: get("school"),
    class_name: get("class_name"),
    phone: get("phone"),
    parent_phone: get("parent_phone"),
  };

  if (!values.last_name || !values.first_name) return { error: "Овог, нэрээ бөглөнө үү.", values };
  if (values.last_name.length > 60 || values.first_name.length > 60) return { error: "Овог, нэр хэт урт байна.", values };
  if (!values.school || values.school.length > 120) return { error: "Сургуулийнхаа нэрийг бөглөнө үү.", values };
  if (!values.class_name || values.class_name.length > 10) return { error: "Ангиа бөглөнө үү (ж: 11б).", values };

  const phone = normalizePhone(values.phone);
  if (!phone) return { error: "Өөрийн утасны дугаараа 8 оронтойгоор бичнэ үү.", values };
  const parentPhone = normalizePhone(values.parent_phone);
  if (!parentPhone) return { error: "Эцэг эхийн утасны дугаарыг 8 оронтойгоор бичнэ үү.", values };
  if (phone === parentPhone) return { error: "Эцэг эхийн утас өөрийн утаснаас өөр байх ёстой.", values };

  return { values: { ...values, phone, parent_phone: parentPhone } };
}
