<?php
declare(strict_types=1);
?><!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#1769aa">
  <title>Student Portfolio | SmearView Vocational School</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/app.css?v=<?= filemtime(__DIR__ . '/assets/css/app.css') ?>">
</head>
<body>
  <div id="app" aria-live="polite">
    <div class="boot-screen"><div class="brand-mark">SV</div><p>Loading your portfolio…</p></div>
  </div>
  <div id="toast-region" class="toast-region" aria-live="assertive"></div>
  <script>window.PORTFOLIO_RESET_TOKEN = <?= json_encode((string)($_GET['token'] ?? ''), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;</script>
  <script>window.PORTFOLIO_CONFIG = { apiBase: new URL('../../student-portfolio-api/', window.location.href).href.replace(/\/$/, '') };</script>
  <script src="assets/js/app.js?v=<?= filemtime(__DIR__ . '/assets/js/app.js') ?>" defer></script>
</body>
</html>