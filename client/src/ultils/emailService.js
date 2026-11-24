import emailjs from "@emailjs/browser";

const SERVICE_ID = "service_8dwefsq";
const TEMPLATE_ID = "template_y2z4g8w";
const PUBLIC_KEY = "SWyst4JfNKNBfPmYx";

emailjs.init({
  publicKey: PUBLIC_KEY,
});

export const sendUserIdEmail = async ({
  name,
  email,
  userId,
  idType,
}) => {
  try {
    const templateParams = {
      to_name: name,
      to_email: email,
      user_id: userId,
      id_type: idType,
    };

    const response = await emailjs.send(
      SERVICE_ID,
      TEMPLATE_ID,
      templateParams
    );

    console.log("Email sent successfully:", response.status);

    return {
      success: true,
      response,
    };
  } catch (error) {
    console.error("EmailJS error:", error);

    return {
      success: false,
      error,
    };
  }
};