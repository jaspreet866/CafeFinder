import Swal from "sweetalert2"

const getBaseOptions = () => {
  const darkMode = document.body.classList.contains("dark-mode")

  return {
    confirmButtonColor: darkMode ? "#818cf8" : "#4f46e5",
    background: darkMode ? "#0f172a" : "#ffffff",
    color: darkMode ? "#f8fafc" : "#172033"
  }
}

export const showToast = (icon, title, text = "") => {
  return Swal.fire({
    ...getBaseOptions(),
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 2600,
    timerProgressBar: true,
    icon,
    title,
    text
  })
}

export const showSuccess = (title, text = "") => {
  return showToast("success", title, text)
}

export const showError = (title, text = "") => {
  return Swal.fire({
    ...getBaseOptions(),
    icon: "error",
    title,
    text
  })
}

export const showWarning = (title, text = "") => {
  return Swal.fire({
    ...getBaseOptions(),
    icon: "warning",
    title,
    text
  })
}

export const showInfo = (title, text = "") => {
  return showToast("info", title, text)
}

export const showConfirm = ({
  title,
  text = "",
  confirmButtonText = "Confirm",
  cancelButtonText = "Cancel",
  icon = "question",
  confirmButtonColor
}) => {
  const base = getBaseOptions()
  return Swal.fire({
    ...base,
    icon,
    title,
    text,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    confirmButtonColor: confirmButtonColor || base.confirmButtonColor,
    cancelButtonColor: "#64748b"
  })
}
