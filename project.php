<?php defined('AUTOMAD') or die('Direct access not permitted!'); ?>
<@ snippets/header.php @>

<div class="ps-page ps-page--detail" id="top">
	<div class="ps-orange-grid ps-orange-grid--subtle" aria-hidden="true"></div>

	<main class="ps-proj-main">
		<header class="ps-proj-topbar" data-hover-header>
			<div class="ps-proj-topbar__left">
				<div class="ps-proj-topbar__menu">
					<a class="ps-header__brand" href="/de/">@{ headerBrand | def ('[BD]') }</a>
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
				<a class="ps-proj-back" href="@{ projectBackUrl | def ('/de/#projekte') }">← PROJEKTE</a>
			</div>

			<div class="ps-header__panel ps-proj-topbar__panel" id="ps-header-panel">
				<div class="ps-header__identity">
					<p class="ps-header__title">@{ headerTitle | def ('BENNYD.DE — BENJAMIN DAHL') }</p>
					<p class="ps-header__meta">@{ headerMeta | def ('GRAFIK, SCHRIFT, INFORMATION // BERLIN') }</p>
				</div>
				<nav class="ps-header__nav" aria-label="Hauptnavigation">
					<a class="ps-header__nav-link" href="/de/#projekte">@{ navLabelProjects | def ('[01] PROJEKTE') }</a>
					<a class="ps-header__nav-link" href="/de/#ueber-mich">@{ navLabelAbout | def ('[02] ÜBER MICH') }</a>
					<a class="ps-header__nav-link" href="/de/#kontakt">@{ navLabelContact | def ('[03] KONTAKT') }</a>
				</nav>
			</div>
		</header>

		<section class="ps-proj-slider" data-proj-slider aria-label="Projekt-Bildergalerie" tabindex="0">
			<header class="ps-proj-slider__header">
				<@ if @{ projectCategory } or @{ projectYear | def (@{ date }) } @>
					<p class="ps-proj-eyebrow">
						@{ projectCategory }<@ if @{ projectCategory } and @{ projectYear | def (@{ date }) } @> · <@ end @>@{ projectYear | def (@{ date }) }
					</p>
				<@ end @>
				<h1 class="ps-proj-title">@{ title }</h1>
			</header>

			<div class="ps-proj-slider__track" data-slider-track>
				<@ if @{ +gallery } @>
					@{ +gallery }
				<@ else @>
					<@ if @{ imageHero } and not @{ imageHero | match ('/\.svg$/i') } @>
						<div class="ps-proj-slider__slide">
							<img src="@{ imageHero }" alt="@{ title }" />
						</div>
					<@ else @>
						<@ if @{ imageTeaser } and not @{ imageTeaser | match ('/\.svg$/i') } @>
							<div class="ps-proj-slider__slide">
								<img src="@{ imageTeaser }" alt="@{ title }" />
							</div>
						<@ else @>
							<div class="ps-proj-slider__slide ps-proj-slider__slide--placeholder">
								<span class="ps-proj-slider__placeholder-label">FIG. 01 — AUTOMAD IMAGE SLIDER</span>
							</div>
						<@ end @>
					<@ end @>
				<@ end @>
			</div>

			<button type="button" class="ps-proj-slider__arrow ps-proj-slider__arrow--prev" data-slider-prev aria-label="Vorheriges Bild">←</button>
			<button type="button" class="ps-proj-slider__arrow ps-proj-slider__arrow--next" data-slider-next aria-label="Nächstes Bild">→</button>

			<div class="ps-proj-slider__controls">
				<div class="ps-proj-slider__dots" data-slider-dots role="tablist" aria-label="Folienauswahl"></div>
				<button type="button" class="ps-proj-info-btn" data-proj-info-open>[ i ] INFO</button>
			</div>

			<dialog class="ps-proj-modal" data-proj-info-dialog aria-labelledby="proj-info-title">
				<div class="ps-proj-modal__topbar">
					<button type="button" class="ps-proj-modal__close" data-proj-info-close aria-label="Schließen">[×]</button>
				</div>
				<div class="ps-proj-modal__body">
					<h2 class="ps-proj-modal__title" id="proj-info-title">
						<@ if @{ projectCode } @>@{ projectCode } // <@ end @>@{ title }
					</h2>
					<dl class="ps-proj-modal__specs">
						<div class="ps-proj-modal__spec">
							<dt>Jahr</dt>
							<dd>@{ projectYear | def (@{ date }) | def ('—') }</dd>
						</div>
						<@ if @{ projectLocation } @>
							<div class="ps-proj-modal__spec">
								<dt>Ort</dt>
								<dd>@{ projectLocation }</dd>
							</div>
						<@ end @>
						<div class="ps-proj-modal__spec">
							<dt>Auftraggeber</dt>
							<dd>@{ projectClient | def ('—') }</dd>
						</div>
						<div class="ps-proj-modal__spec">
							<dt>Leistungen</dt>
							<dd>@{ projectRole | def (@{ projectCategory }) | def ('—') }</dd>
						</div>
					</dl>
					<hr class="ps-proj-modal__rule" />
					<div class="ps-proj-modal__content">
						<@ if @{ +main } @>
							@{ +main }
						<@ else @>
							<@ if @{ textTeaser } @>
								@{ textTeaser | markdown }
							<@ end @>
							@{ text | markdown }
						<@ end @>
					</div>
				</div>
			</dialog>
		</section>

		<@ newPagelist { type: 'siblings', sort: @{ sortPages | def ('date desc') } } @>
		<@ if @{ :pagelistCount } @>
			<nav class="ps-proj-nav" aria-label="Projekt-Navigation">
				<div class="ps-proj-nav__prev">
					<@ with prev @>
						<a class="ps-proj-nav__link" href="@{ url }">← VORHERIGES</a>
					<@ end @>
				</div>
				<div class="ps-proj-nav__next">
					<@ with next @>
						<a class="ps-proj-nav__link" href="@{ url }">NÄCHSTES →</a>
					<@ end @>
				</div>
			</nav>
		<@ end @>

		<footer class="ps-proj-footer">
			<p class="ps-proj-footer__copy">@{ footerCopyright | def ('© 2026 BENJAMIN DAHL // BERLIN') }</p>
			<div class="ps-proj-footer__links">
				<a class="ps-proj-footer__link" href="@{ footerImprintUrl | def ('/de/impressum') }">@{ footerImprintLabel | def ('IMPRESSUM') }</a>
				<a class="ps-proj-footer__link" href="@{ footerPrivacyUrl | def ('/de/datenschutz') }">@{ footerPrivacyLabel | def ('DATENSCHUTZ') }</a>
				<a class="ps-proj-footer__top" href="#top" aria-label="Zum Seitenanfang">↑</a>
			</div>
		</footer>
	</main>
</div>

<script defer src="/packages/bennyd/portfolio/dist/portfolio.js"></script>
@{ itemsFooter }
</body>
</html>
