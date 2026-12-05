<?php defined('AUTOMAD') or die('Direct access not permitted!'); ?>
<!doctype html>
<html lang="@{ :lang | def('de') }">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>404 | @{ sitename }</title>
	<@ with @{ favicon } @><link href="@{ :file }" rel="shortcut icon" type="image/x-icon" /><@ end @>
	<@ with @{ appleTouchIcon } @><link href="@{ :file }" rel="apple-touch-icon" /><@ end @>
	<link rel="stylesheet" href="/packages/bennyd/portfolio/dist/page-not-found.css" />
</head>
<body>
	<main class="not-found">
		<div class="not-found__box">404</div>
	</main>
</body>
</html>
