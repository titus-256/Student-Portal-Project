<?php
$token = $_GET['token'] ?? '';

if (empty($token)) {
    die('Invalid reset link. No token provided.');
}
?>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Password - Student Portfolio</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            padding: 20px;
        }
        .container {
            background: white;
            padding: 40px;
            border-radius: 20px;
            max-width: 550px;
            width: 100%;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        .logo {
            text-align: center;
            margin-bottom: 20px;
        }
        .logo span {
            font-size: 48px;
        }
        h1 { 
            color: #2d3748; 
            font-size: 28px;
            margin-bottom: 8px;
            text-align: center;
        }
        .subtitle {
            color: #718096;
            text-align: center;
            margin-bottom: 30px;
            font-size: 15px;
        }
        .info-box {
            background: #ebf8ff;
            border-left: 4px solid #3182ce;
            padding: 15px 18px;
            border-radius: 8px;
            margin-bottom: 25px;
        }
        .info-box p {
            color: #2c5282;
            font-size: 14px;
            line-height: 1.6;
            margin: 0;
        }
        .token-section {
            background: #f7fafc;
            border: 2px dashed #e2e8f0;
            border-radius: 12px;
            padding: 20px;
            margin: 20px 0;
            text-align: center;
            transition: all 0.3s;
            cursor: pointer;
        }
        .token-section:hover {
            border-color: #3182ce;
            background: #ebf8ff;
        }
        .token-label {
            font-size: 12px;
            color: #a0aec0;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 8px;
        }
        .token-value {
            font-family: 'Courier New', monospace;
            font-size: 15px;
            color: #2d3748;
            word-break: break-all;
            user-select: all;
            font-weight: 600;
        }
        .copied-message {
            display: none;
            color: #38a169;
            font-weight: 600;
            font-size: 14px;
        }
        .steps {
            margin: 25px 0;
            padding: 0;
            list-style: none;
        }
        .steps li {
            padding: 12px 0;
            border-bottom: 1px solid #edf2f7;
            display: flex;
            align-items: center;
            gap: 14px;
            font-size: 14px;
            color: #2d3748;
        }
        .steps li:last-child {
            border-bottom: none;
        }
        .step-number {
            background: #3182ce;
            color: white;
            width: 30px;
            height: 30px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            font-weight: bold;
            flex-shrink: 0;
        }
        .btn-group {
            display: flex;
            flex-direction: column;
            gap: 10px;
            margin: 20px 0;
        }
        .btn {
            display: block;
            width: 100%;
            padding: 14px;
            border: none;
            border-radius: 10px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            text-align: center;
            text-decoration: none;
            transition: all 0.3s;
        }
        .btn-primary {
            background: #3182ce;
            color: white;
        }
        .btn-primary:hover {
            background: #2c5282;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(49, 130, 206, 0.4);
        }
        .btn-success {
            background: #38a169;
            color: white;
        }
        .btn-success:hover {
            background: #276749;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(56, 161, 105, 0.4);
        }
        .btn-outline {
            background: transparent;
            color: #3182ce;
            border: 2px solid #3182ce;
        }
        .btn-outline:hover {
            background: #3182ce;
            color: white;
        }
        .fallback-box {
            margin-top: 20px;
            padding: 16px;
            background: #fefcbf;
            border-radius: 10px;
            border: 1px solid #f6e05e;
        }
        .fallback-box strong {
            display: block;
            color: #744210;
            font-size: 14px;
            margin-bottom: 5px;
        }
        .fallback-box p {
            color: #744210;
            font-size: 13px;
            margin: 0;
            line-height: 1.5;
        }
        .expiry {
            text-align: center;
            font-size: 12px;
            color: #a0aec0;
            margin-top: 20px;
        }
        @media (max-width: 480px) {
            .container { padding: 25px; }
            h1 { font-size: 24px; }
            .steps li { font-size: 13px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="logo"><span>🔐</span></div>
        <h1>Reset Password</h1>
        <p class="subtitle">Student Portfolio • Gulu University</p>

        <div class="info-box">
            <p>Choose the website option to reset your password here, or copy the token and continue in the Student Portfolio app.</p>
        </div>

        <div class="token-section" onclick="copyToken()" id="tokenBox">
            <div class="token-label">📋 Tap to copy your reset token</div>
            <div class="token-value" id="tokenValue"><?php echo htmlspecialchars($token); ?></div>
            <div class="copied-message" id="copiedMsg">✅ Copied to clipboard!</div>
        </div>

        <ol class="steps">
            <li>
                <span class="step-number">1</span>
                <span>Open the Student Portfolio app on your phone</span>
            </li>
            <li>
                <span class="step-number">2</span>
                <span>Tap "Forgot Password?" → Enter email → "Reset Password"</span>
            </li>
            <li>
                <span class="step-number">3</span>
                <span>Paste the token above and enter your new password</span>
            </li>
        </ol>

        <div class="btn-group">
            <a href="http://<?php echo htmlspecialchars($_SERVER['HTTP_HOST'] ?? 'localhost', ENT_QUOTES, 'UTF-8'); ?>/StudentPortfolioApp/website/?token=<?php echo urlencode($token); ?>" class="btn btn-primary">
                🌐 Reset on the website
            </a>
            <a href="studentportfolio://reset?token=<?php echo urlencode($token); ?>" class="btn btn-primary">
                📱 Open App & Reset Password
            </a>
            <button class="btn btn-success" onclick="copyToken()">
                📋 Copy Token
            </button>
        </div>

        <div class="fallback-box">
            <strong>⚠️ Using Expo Go?</strong>
            <p>
                If the app doesn't open automatically, just <strong>copy the token</strong> above 
                and paste it manually in the app's Reset Password screen. This works perfectly with Expo Go!
            </p>
        </div>

        <div class="expiry">⏰ This token expires in 1 hour</div>
    </div>

    <script>
        function copyToken() {
            const token = document.getElementById('tokenValue').textContent;
            const box = document.getElementById('tokenBox');
            const msg = document.getElementById('copiedMsg');
            
            // Copy to clipboard
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(token).then(() => {
                    showCopiedMessage(box, msg);
                }).catch(() => {
                    fallbackCopy(token);
                });
            } else {
                fallbackCopy(token);
            }
        }

        function fallbackCopy(text) {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            
            const box = document.getElementById('tokenBox');
            const msg = document.getElementById('copiedMsg');
            showCopiedMessage(box, msg);
        }

        function showCopiedMessage(box, msg) {
            // Hide token, show copied message
            const tokenDiv = box.querySelector('.token-value');
            const labelDiv = box.querySelector('.token-label');
            tokenDiv.style.display = 'none';
            labelDiv.style.display = 'none';
            msg.style.display = 'block';
            box.style.borderColor = '#38a169';
            box.style.background = '#f0fff4';
            
            setTimeout(() => {
                tokenDiv.style.display = 'block';
                labelDiv.style.display = 'block';
                msg.style.display = 'none';
                box.style.borderColor = '#e2e8f0';
                box.style.background = '#f7fafc';
            }, 3000);
        }

        // Try to open app automatically after 1.5 seconds
        setTimeout(function() {
            window.location.href = "studentportfolio://reset?token=<?php echo urlencode($token); ?>";
        }, 1500);
    </script>
</body>
</html>