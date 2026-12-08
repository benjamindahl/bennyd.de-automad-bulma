<?php defined('AUTOMAD') or die('Direct access not permitted!'); ?>
<@ snippets/header.php @>

<div class="ps-page" id="top">
	<header class="ps-header" data-hover-header>
		<div class="ps-header__bar">
			<div class="ps-header__left">
				<a class="ps-header__brand" href="#top">@{ headerBrand | def ('[BD]') }</a>
				<button
					type="button"
					class="ps-header__menu-btn"
					aria-label="Menü"
					aria-expanded="false"
					aria-controls="ps-header-panel"
					data-hover-header-toggle
				>
					<svg class="ps-header__hamburger" width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true">
						<line x1="1" y1="2" x2="17" y2="2" />
						<line x1="1" y1="7" x2="17" y2="7" />
						<line x1="1" y1="12" x2="17" y2="12" />
					</svg>
				</button>
			</div>
			<div class="ps-header__right">
				<span class="ps-header__coords" data-coords aria-live="off">X: 0000 Y: 0000</span>
			</div>
		</div>

		<div class="ps-header__panel" id="ps-header-panel">
			<div class="ps-header__identity">
				<p class="ps-header__title">@{ headerTitle | def ('BENNYD.DE — BENJAMIN DAHL') }</p>
				<p class="ps-header__meta">@{ headerMeta | def ('GRAFIK, SCHRIFT, INFORMATION // BERLIN') }</p>
			</div>
			<nav class="ps-header__nav" aria-label="Hauptnavigation">
				<a class="ps-header__nav-link" href="#projekte">@{ navLabelProjects | def ('[01] PROJEKTE') }</a>
				<a class="ps-header__nav-link" href="#ueber-mich">@{ navLabelAbout | def ('[02] ÜBER MICH') }</a>
				<a class="ps-header__nav-link" href="#kontakt">@{ navLabelContact | def ('[03] KONTAKT') }</a>
			</nav>
		</div>
	</header>

	<section class="ps-prehero" aria-label="Interaktive Einführung">
		<canvas class="ps-prehero__canvas" data-isobath-prehero aria-hidden="true"></canvas>
		<a class="ps-btn ps-btn--primary ps-prehero__cta" href="#hero-dark" data-isobath-skip>@{ preheroStartLabel | def ("Los geht's ↓") }</a>
	</section>

	<section class="ps-hero-dark" id="hero-dark">
		<canvas class="ps-hero-dark__canvas" data-isobath-dark aria-hidden="true"></canvas>
		<div class="ps-orange-grid" aria-hidden="true"></div>

		<div class="ps-hero-dark__bg-words" aria-hidden="true">
			<span class="ps-hero-dark__bg-word ps-hero-dark__bg-word--1">@{ heroBgWord1 | def ('DEN\nKEN') }</span>
			<span class="ps-hero-dark__bg-word ps-hero-dark__bg-word--2">@{ heroBgWord2 | def ('ENT\nWER\nFEN') }</span>
			<span class="ps-hero-dark__bg-word ps-hero-dark__bg-word--3">@{ heroBgWord3 | def ('ENT\nWICK\nELN') }</span>
		</div>

		<div class="ps-hero-dark__inner">
			<div class="ps-hero-dark__stack" data-reveal>
				<p class="ps-hero-dark__eyebrow">@{ heroEyebrow | def ('BENJAMIN DAHL') }</p>
				<div class="ps-hero-dark__strips">
					<span class="ps-hero-dark__strip">@{ heroStrip1 | def ('GRAFIK') }</span>
					<span class="ps-hero-dark__strip">@{ heroStrip2 | def ('SCHRIFT') }</span>
					<span class="ps-hero-dark__strip">@{ heroStrip3 | def ('INFORMATION') }</span>
				</div>
				<p class="ps-hero-dark__subline">@{ heroSubline | def ('Ausstellungsdesign, räumliche Kommunikation,\nLeitsysteme und digitale Oberflächen.') }</p>
			</div>
		</div>

		<a class="ps-hero-dark__cta" href="#projekte">@{ heroCtaLabel | def ('[01] PROJEKTE ANSEHEN ↓') }</a>
	</section>

	<main class="ps-sheet-wrap">
		<div class="ps-sheet">
			<span class="ps-crosshair ps-crosshair--tl" aria-hidden="true"></span>
			<span class="ps-crosshair ps-crosshair--tr" aria-hidden="true"></span>
			<span class="ps-crosshair ps-crosshair--bl" aria-hidden="true"></span>
			<span class="ps-crosshair ps-crosshair--br" aria-hidden="true"></span>

			<@ newPagelist {
				type: 'children',
				context: @{ showPagesBelow | def ('/de/projekte') },
				sort: @{ sortPages | def ('date desc') }
			} @>

			<section class="ps-section" id="projekte" aria-labelledby="heading-projekte">
				<header class="ps-section__header" data-reveal>
					<span class="ps-badge">@{ projectsBadge | def ('01') }</span>
					<h2 class="ps-section__title" id="heading-projekte">@{ projectsTitle | def ('AUSGEWÄHLTE PROJEKTE & LINKS') }</h2>
				</header>

				<div class="ps-projects-grid">
					<@ set { _featCount: 0 } @>
					<@ foreach in pagelist @>
						<@ if @{ checkboxFeatured } and @{ _featCount } < 8 @>
							<@ set { _featCount: @{ _featCount | +1 } } @>
							<article class="ps-card" data-reveal>
								<div class="ps-card__meta">
									<span class="ps-card__code">@{ projectYear | def (@{ date }) }</span>
									<@ if @{ projectCategory } @>
										<span class="ps-card__info">@{ projectCategory }</span>
									<@ end @>
								</div>
								<a class="ps-card__media" href="@{ url }">
									<@ if @{ imageTeaser } @>
										<img src="@{ imageTeaser }" alt="@{ title }" loading="lazy" />
									<@ end @>
									<div class="ps-card__overlay">
										<h3 class="ps-card__title">@{ title }</h3>
										<@ if @{ textTeaser } @>
											<p class="ps-card__teaser">@{ textTeaser | stripTags }</p>
										<@ end @>
									</div>
								</a>
							</article>
						<@ end @>
					<@ end @>
				</div>

				<@ set { _archCount: 0 } @>
				<@ foreach in pagelist @>
					<@ if not @{ checkboxFeatured } @>
						<@ set { _archCount: @{ _archCount | +1 } } @>
					<@ end @>
				<@ end @>

				<@ if @{ _archCount } > 0 @>
					<details class="ps-archive" data-reveal>
						<summary class="ps-archive__summary">
							<span class="ps-archive__heading">@{ projectsArchiveTitle | def ('WEITERE PROJEKTE & ARCHIV') }</span>
						</summary>
						<div class="ps-archive__list">
							<@ foreach in pagelist @>
								<@ if not @{ checkboxFeatured } @>
									<a class="ps-archive__row" href="@{ url }">
										<span class="ps-archive__year">@{ projectYear | def (@{ date }) }</span>
										<span class="ps-archive__title">@{ title }</span>
										<span class="ps-archive__cat">@{ projectCategory }</span>
									</a>
								<@ end @>
							<@ end @>
						</div>
					</details>
				<@ end @>
			</section>

			<section class="ps-section ps-section--dark" id="ueber-mich" aria-labelledby="heading-ueber-mich">
				<div class="ps-orange-grid ps-orange-grid--subtle" aria-hidden="true"></div>
				<span class="ps-crosshair ps-crosshair--tl ps-crosshair--light" aria-hidden="true"></span>
				<span class="ps-crosshair ps-crosshair--tr ps-crosshair--light" aria-hidden="true"></span>
				<span class="ps-crosshair ps-crosshair--bl ps-crosshair--light" aria-hidden="true"></span>
				<span class="ps-crosshair ps-crosshair--br ps-crosshair--light" aria-hidden="true"></span>

				<header class="ps-section__header" data-reveal>
					<span class="ps-badge ps-badge--inverted">@{ aboutBadge | def ('02') }</span>
					<h2 class="ps-section__title" id="heading-ueber-mich">@{ aboutTitle | def ('ÜBER MICH') }</h2>
				</header>

				<div class="ps-about-grid">
					<figure class="ps-about-fig" data-reveal>
						<div class="ps-about-fig__label">@{ aboutFigureLabel | def ('FIG. 02 // PORTRAIT') }</div>
						<div class="ps-about-fig__frame">
							<img src="@{ imageAbout | def ('/shared/svg/fig-02.svg') }" alt="@{ aboutFigureLabel | def ('Benjamin Dahl Portrait') }" loading="lazy" />
						</div>
					</figure>

					<div class="ps-about-content" data-reveal>
						<@ if @{ +about } @>
							@{ +about }
						<@ else @>
							@{ textAbout | markdown }
						<@ end @>
					</div>
				</div>
			</section>

			<section class="ps-section" id="kontakt" aria-labelledby="heading-kontakt">
				<header class="ps-section__header" data-reveal>
					<span class="ps-badge">@{ contactBadge | def ('03') }</span>
					<h2 class="ps-section__title" id="heading-kontakt">@{ contactTitle | def ('KONTAKT') }</h2>
				</header>

				<div class="ps-contact-list" data-reveal>
					<@ if @{ contactEmail } @>
						<a class="ps-contact-row" href="mailto:@{ contactEmail }">
							<span class="ps-nf-icon" aria-hidden="true">&#xf0e0;</span>
							<span class="ps-contact-row__label">@{ contactEmailLabel | def ('E-MAIL') }</span>
							<span class="ps-contact-row__value">@{ contactEmail }</span>
							<span class="ps-contact-row__arrow" aria-hidden="true">→</span>
						</a>
					<@ end @>

					<@ if @{ contactLinkedinUrl } @>
						<a class="ps-contact-row" href="@{ contactLinkedinUrl }" target="_blank" rel="noopener noreferrer">
							<span class="ps-nf-icon" aria-hidden="true">&#xf08c;</span>
							<span class="ps-contact-row__label">@{ contactLinkedinLabel | def ('LINKEDIN') }</span>
							<span class="ps-contact-row__value">@{ contactLinkedinHandle | def (@{ contactLinkedinUrl }) }</span>
							<span class="ps-contact-row__arrow" aria-hidden="true">↗</span>
						</a>
					<@ end @>

					<@ if @{ contactGithubUrl } @>
						<a class="ps-contact-row" href="@{ contactGithubUrl }" target="_blank" rel="noopener noreferrer">
							<span class="ps-nf-icon" aria-hidden="true">&#xf16d;</span>
							<span class="ps-contact-row__label">@{ contactGithubLabel | def ('GITHUB') }</span>
							<span class="ps-contact-row__value">@{ contactGithubHandle | def (@{ contactGithubUrl }) }</span>
							<span class="ps-contact-row__arrow" aria-hidden="true">↗</span>
						</a>
					<@ end @>
				</div>
			</section>

			<footer class="ps-footer">
				<p class="ps-footer__copy">@{ footerCopyright | def ('© 2026 BENJAMIN DAHL // BERLIN') }</p>
				<div class="ps-footer__links">
					<a class="ps-footer__cv" href="@{ footerCvUrl | def ('/de/lebenslauf') }">@{ footerCvLabel | def ('LEBENSLAUF →') }</a>
					<@ if @{ footerImprintUrl | def ('/de/impressum') } @>
						<a class="ps-footer__link" href="@{ footerImprintUrl | def ('/de/impressum') }">@{ footerImprintLabel | def ('IMPRESSUM') }</a>
					<@ end @>
					<@ if @{ footerPrivacyUrl | def ('/de/datenschutz') } @>
						<a class="ps-footer__link" href="@{ footerPrivacyUrl | def ('/de/datenschutz') }">@{ footerPrivacyLabel | def ('DATENSCHUTZ') }</a>
					<@ end @>
					<a class="ps-footer__top" href="#top" aria-label="Zum Seitenanfang">↑</a>
				</div>
			</footer>
		</div>
	</main>
</div>

<script defer src="/packages/bennyd/portfolio/dist/portfolio.js"></script>
@{ itemsFooter }
</body>
</html>
