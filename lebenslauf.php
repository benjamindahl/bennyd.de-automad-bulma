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
				<a class="cv-lang-btn" href="@{ cvLangUrl | def ('/en/resume/') }" aria-label="English CV">
					<svg class="cv-lang-btn__icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<circle cx="12" cy="12" r="10"></circle>
						<line x1="2" y1="12" x2="22" y2="12"></line>
						<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
					</svg>
					<span>@{ cvLangLabel | def ('EN') }</span>
				</a>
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
