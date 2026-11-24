
// =====================================================
// KMV EVENTHUB - PASSWORD RESET EMAIL TEMPLATE
// =====================================================

export const passwordResetEmailTemplate = ({
  name,
  resetLink,
}) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />

  <title>KMV EventHub Password Reset</title>

  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f5efe7;
      font-family: Arial, Helvetica, sans-serif;
      color: #333333;
    }

    .wrapper {
      width: 100%;
      padding: 40px 15px;
      box-sizing: border-box;
    }

    .container {
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.08);
    }

    .header {
      background: #315bb5;
      padding: 28px 25px;
      text-align: center;
    }

    .header h1 {
      margin: 0;
      color: #ffffff;
      font-size: 25px;
    }

    .content {
      padding: 35px 30px;
    }

    .content h2 {
      color: #24478f;
      margin-top: 0;
      font-size: 22px;
    }

    .content p {
      font-size: 15px;
      line-height: 1.7;
      color: #555555;
    }

    .button-wrapper {
      text-align: center;
      margin: 30px 0;
    }

    .reset-button {
      display: inline-block;
      padding: 13px 28px;
      background-color: #315bb5;
      color: #ffffff !important;
      text-decoration: none;
      border-radius: 7px;
      font-size: 15px;
      font-weight: bold;
    }

    .expiry {
      background-color: #eaf1ff;
      border-left: 4px solid #315bb5;
      padding: 12px 15px;
      margin: 20px 0;
      font-size: 14px;
      color: #24478f;
    }

    .link-box {
      word-break: break-all;
      background: #f7f7f7;
      padding: 12px;
      border-radius: 6px;
      font-size: 12px;
      color: #666666;
    }

    .footer {
      text-align: center;
      background: #f8f8f8;
      padding: 20px;
      color: #777777;
      font-size: 13px;
    }

    .footer strong {
      color: #315bb5;
    }

    @media (max-width: 600px) {
      .content {
        padding: 25px 20px;
      }

      .header h1 {
        font-size: 21px;
      }
    }
  </style>
</head>

<body>

  <div class="wrapper">

    <div class="container">

      <!-- HEADER -->
      <div class="header">
        <h1>KMV EventHub</h1>
      </div>

      <!-- CONTENT -->
      <div class="content">

        <h2>Password Reset Request</h2>

        <p>
          Hello <strong>${name || "User"}</strong>,
        </p>

        <p>
          We received a request to reset the password for your
          KMV EventHub account.
        </p>

        <p>
          Click the button below to create a new password:
        </p>

        <!-- RESET BUTTON -->
        <div class="button-wrapper">
          <a
            href="${resetLink}"
            class="reset-button"
            target="_blank"
          >
            Reset Password
          </a>
        </div>

        <!-- EXPIRY -->
        <div class="expiry">
          This password reset link will expire in
          <strong>15 minutes</strong>.
        </div>

        <p>
          If you did not request a password reset, you can safely
          ignore this email. Your password will remain unchanged.
        </p>

        <p>
          For your security, please do not share this reset link
          with anyone.
        </p>

      </div>

      <!-- FOOTER -->
      <div class="footer">
        <strong>KMV EventHub</strong>
        <br />
        Kanya Maha Vidyalaya
        <br />
        © 2026 KMV EventHub. All rights reserved.
      </div>

    </div>

  </div>

</body>
</html>
`;
};
