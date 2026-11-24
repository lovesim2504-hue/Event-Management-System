
// =========================================================
// KMV EVENTHUB - HOD CREDENTIALS EMAIL TEMPLATE
// =========================================================

export const hodCredentialsEmailTemplate = ({
  name,
  email,
  hodId,
  temporaryPassword,
  department,
  loginUrl,
}) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />

  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0"
  />

  <title>KMV EventHub HOD Account</title>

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
      padding: 30px 25px;
      text-align: center;
    }

    .header h1 {
      margin: 0;
      color: #ffffff;
      font-size: 26px;
    }

    .header p {
      margin: 8px 0 0;
      color: #eaf1ff;
      font-size: 14px;
    }

    .content {
      padding: 35px 30px;
    }

    .content h2 {
      margin-top: 0;
      color: #24478f;
      font-size: 22px;
    }

    .content p {
      font-size: 15px;
      line-height: 1.7;
      color: #555555;
    }

    .credentials {
      background: #eaf1ff;
      border-radius: 10px;
      padding: 20px;
      margin: 25px 0;
    }

    .credential-row {
      padding: 10px 0;
      border-bottom: 1px solid #d5e1f8;
    }

    .credential-row:last-child {
      border-bottom: none;
    }

    .label {
      display: block;
      color: #666666;
      font-size: 13px;
      margin-bottom: 4px;
    }

    .value {
      display: block;
      color: #24478f;
      font-size: 16px;
      font-weight: bold;
      word-break: break-word;
    }

    .password {
      font-family: monospace;
      background: #ffffff;
      padding: 6px 9px;
      border-radius: 5px;
      display: inline-block;
    }

    .button-wrapper {
      text-align: center;
      margin: 30px 0;
    }

    .login-button {
      display: inline-block;
      padding: 13px 30px;
      background-color: #315bb5;
      color: #ffffff !important;
      text-decoration: none;
      border-radius: 7px;
      font-size: 15px;
      font-weight: bold;
    }

    .security {
      background: #fff8e6;
      border-left: 4px solid #e0a800;
      padding: 14px 16px;
      margin: 25px 0;
      font-size: 14px;
      line-height: 1.6;
      color: #665200;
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
        font-size: 22px;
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

        <p>HOD Account Created</p>

      </div>


      <!-- CONTENT -->

      <div class="content">

        <h2>Welcome to KMV EventHub</h2>

        <p>
          Hello <strong>${name || "HOD"}</strong>,
        </p>

        <p>
          Your HOD account has been successfully created
          by the KMV EventHub Super Admin.
        </p>

        <p>
          You can use the following credentials to access
          your HOD dashboard.
        </p>


        <!-- CREDENTIALS -->

        <div class="credentials">

          <div class="credential-row">

            <span class="label">
              HOD ID
            </span>

            <span class="value">
              ${hodId}
            </span>

          </div>


          <div class="credential-row">

            <span class="label">
              Department
            </span>

            <span class="value">
              ${department || "Not specified"}
            </span>

          </div>


          <div class="credential-row">

            <span class="label">
              Login Email
            </span>

            <span class="value">
              ${email}
            </span>

          </div>


          <div class="credential-row">

            <span class="label">
              Temporary Password
            </span>

            <span class="value">

              <span class="password">
                ${temporaryPassword}
              </span>

            </span>

          </div>

        </div>


        <!-- LOGIN BUTTON -->

        <div class="button-wrapper">

          <a
            href="${loginUrl}"
            class="login-button"
            target="_blank"
          >
            Login to KMV EventHub
          </a>

        </div>


        <!-- SECURITY NOTICE -->

        <div class="security">

          <strong>Security Notice:</strong>

          <br />

          This is a temporary password.
          Please change your password after your
          first login and do not share your credentials
          with anyone.

        </div>


        <p>
          If you did not expect to receive this email,
          please contact the KMV EventHub administrator.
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

