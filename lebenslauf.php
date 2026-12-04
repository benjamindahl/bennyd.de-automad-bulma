<?php defined('AUTOMAD') or die('Direct access not permitted!'); ?>
<@ snippets/header.php @>

<main class="cv-page">
	<div class="cv-sheet">
		<span class="cv-crosshair cv-crosshair--tl" aria-hidden="true"></span>
		<span class="cv-crosshair cv-crosshair--tr" aria-hidden="true"></span>
		<span class="cv-crosshair cv-crosshair--bl" aria-hidden="true"></span>
		<span class="cv-crosshair cv-crosshair--br" aria-hidden="true"></span>

		<header class="cv-topbar">
			<div class="cv-topbar__left">
				<a class="cv-brand" href="@{ cvBackUrl | def ('/') }">
					<span class="cv-badge">@{ cvBrandBadge | def ('BD') }</span>
					<span class="cv-brand__label">@{ cvBrandLabel }</span>
				</a>
				<a class="cv-back-link" href="@{ cvBackUrl | def ('/') }">@{ cvBackLabel }</a>
			</div>
			<div class="cv-topbar__right">
				<a class="cv-pdf-btn" href="@{ cvPdfUrl | def ('#pdf') }" aria-label="DIN A4 PDF">@{ cvPdfLabel | def ('↓ DIN A4 / PDF') }</a>
			</div>
		</header>

		<section class="cv-hero">
			@{ +header }
		</section>

		<div class="cv-layout">
			<div class="cv-main">
				@{ +main }
			</div>

			<aside class="cv-sidebar">
				@{ +sidebar }
			</aside>
		</div>

		<footer class="cv-footer">
			<p class="cv-footer__left">@{ cvFooterLeft }</p>
			<div class="cv-footer__right">
				@{ cvFooterRight | markdown }
			</div>
		</footer>
	</div>
</main>

	@{ itemsFooter }
</body>
</html>
