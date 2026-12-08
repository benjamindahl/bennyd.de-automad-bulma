<?php
defined('AUTOMAD') or die('Direct access not permitted!');
$isPrintMode = isset($_GET['print']) && $_GET['print'] !== '0';
?>
<@ snippets/header.php @>

<main class="cv-page<?php echo $isPrintMode ? ' cv-page--print' : ''; ?>" id="top" data-print-pages="@{ cvPrintPages | def ('3') }">
	<div class="cv-sheet">
		<span class="cv-crosshair cv-crosshair--tl" aria-hidden="true"></span>
		<span class="cv-crosshair cv-crosshair--tr" aria-hidden="true"></span>
		<span class="cv-crosshair cv-crosshair--bl" aria-hidden="true"></span>
		<span class="cv-crosshair cv-crosshair--br" aria-hidden="true"></span>

		<header class="cv-topbar">
			<div class="cv-topbar__left">
				<a class="cv-home-btn" href="@{ cvBackUrl | def ('/') }">@{ cvHomeLabel | def ('Home') }</a>
				<@ if @{ cvAltUrl } @>
				<a class="cv-alt-btn" href="@{ cvAltUrl }">@{ cvAltLabel | def ('Kurzversion') }</a>
				<@ end @>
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
				<div class="cv-footer__links">@{ cvFooterRight | markdown }</div>
				<a class="cv-top-btn" href="#top" aria-label="Zum Seitenanfang">@{ cvTopLabel | def ('↑') }</a>
			</div>
		</footer>
	</div>
</main>

	@{ itemsFooter }
<?php if ($isPrintMode): ?>
<script>
(function () {
	var pageRoot = document.querySelector('.cv-page--print');
	var sheet = pageRoot && pageRoot.querySelector('.cv-sheet');
	if (!sheet) return;

	var hero = sheet.querySelector('.cv-hero');
	var mainBlocks = Array.from(sheet.querySelectorAll('.cv-main > .am-block'));
	var sideBlocks = Array.from(sheet.querySelectorAll('.cv-sidebar > .am-block'));
	if (mainBlocks.length < 5 || sideBlocks.length < 3) return;

	var badges = ['01', '02', '03', '04', '05'];
	mainBlocks.forEach(function (blk, idx) {
		var h2 = blk.querySelector('h2');
		if (h2) h2.setAttribute('data-badge', badges[idx] || '');
	});

	var footerLeft = (sheet.querySelector('.cv-footer__left') || {}).textContent || 'Benjamin Dahl · Lebenslauf';

	function addCrosshairs(el) {
		['tl', 'tr', 'bl', 'br'].forEach(function (pos) {
			var sp = document.createElement('span');
			sp.className = 'cv-crosshair cv-crosshair--' + pos;
			sp.setAttribute('aria-hidden', 'true');
			el.appendChild(sp);
		});
	}

	function buildPage(num, total, headerEl, leftEls, rightEls) {
		var sec = document.createElement('section');
		sec.className = 'cv-a4-page' + (total === 1 ? ' cv-a4-page--single' : '');
		var frame = document.createElement('div');
		frame.className = 'cv-a4-frame';
		addCrosshairs(frame);
		frame.appendChild(headerEl);

		var body = document.createElement('div');
		body.className = 'cv-a4-body';
		var left = document.createElement('div');
		left.className = 'cv-a4-left';
		leftEls.forEach(function (el) { left.appendChild(el); });

		var right = document.createElement('aside');
		right.className = 'cv-a4-right';
		rightEls.forEach(function (el) { right.appendChild(el); });

		body.appendChild(left);
		body.appendChild(right);
		frame.appendChild(body);

		var foot = document.createElement('footer');
		foot.className = 'cv-a4-footer';
		foot.innerHTML = '<span>' + footerLeft + '</span><span>Seite ' + num + ' / ' + total + '</span>';
		frame.appendChild(foot);

		sec.appendChild(frame);
		return sec;
	}

	var stack = document.createElement('div');
	stack.className = 'cv-a4-stack';

	var isSingle = pageRoot.getAttribute('data-print-pages') === '1' || sideBlocks.length === 3;
	if (isSingle) {
		var sBadges = sideBlocks.length === 3 ? ['A', 'B', 'C'] : [null, 'A', 'B', 'C'];
		sideBlocks.forEach(function (blk, idx) {
			var h2 = blk.querySelector('h2');
			if (h2 && sBadges[idx]) h2.setAttribute('data-badge', sBadges[idx]);
		});
		stack.appendChild(buildPage(1, 1, hero, mainBlocks, sideBlocks));
		sheet.replaceWith(stack);
		return;
	}

	var sec1 = mainBlocks[0];
	var sec1Inner = sec1.querySelector('am-layout-section') || sec1;
	var subH3 = sec1Inner.querySelector('h3.cv-subheading');
	var weitereBlock = document.createElement('div');
	weitereBlock.className = 'am-block cv-section';
	if (subH3) {
		var wH2 = document.createElement('h2');
		wH2.className = 'cv-section__heading';
		wH2.setAttribute('data-badge', '01');
		wH2.textContent = subH3.textContent.trim();
		weitereBlock.appendChild(wH2);
		var cur = subH3.nextSibling;
		subH3.remove();
		while (cur) {
			var next = cur.nextSibling;
			weitereBlock.appendChild(cur);
			cur = next;
		}
	}

	var aboutBlock = sideBlocks[0];
	var compBlock = sideBlocks[1];
	var langBlock = sideBlocks[2];
	var intBlock = sideBlocks[3];

	var langH2 = langBlock.querySelector('h2');
	if (langH2) langH2.setAttribute('data-badge', 'B');
	var intH2 = intBlock.querySelector('h2');
	if (intH2) intH2.setAttribute('data-badge', 'C');

	var compInner = compBlock.querySelector('am-layout-section') || compBlock;
	var compGroups = [];
	var compChildren = Array.from(compInner.children);
	for (var i = 0; i < compChildren.length; i++) {
		if (compChildren[i].tagName === 'H3') {
			var grp = [compChildren[i]];
			var j = i + 1;
			while (j < compChildren.length && compChildren[j].tagName !== 'H3') {
				grp.push(compChildren[j]);
				j++;
			}
			compGroups.push(grp);
			i = j - 1;
		}
	}

	function makeCompWindow(label, slice) {
		var win = document.createElement('div');
		win.className = 'am-block cv-window';
		var h2 = document.createElement('h2');
		h2.setAttribute('data-badge', 'A');
		h2.textContent = label;
		win.appendChild(h2);
		slice.forEach(function (grp) {
			grp.forEach(function (node) { win.appendChild(node); });
		});
		return win;
	}

	var comp1 = makeCompWindow('Kompetenzen (1/2)', compGroups.slice(0, 3));
	var comp2 = makeCompWindow('Kompetenzen (2/2)', compGroups.slice(3));

	function makeCompactHeader(num) {
		var hdr = document.createElement('header');
		hdr.className = 'cv-a4-header';
		hdr.innerHTML = '<span>BENJAMIN DAHL · LEBENSLAUF</span><span>SEITE ' + num + ' / 3</span>';
		return hdr;
	}

	stack.appendChild(buildPage(1, 3, hero, [sec1], [aboutBlock, comp1]));
	stack.appendChild(buildPage(2, 3, makeCompactHeader(2), [weitereBlock, mainBlocks[1], mainBlocks[2]], [comp2]));
	stack.appendChild(buildPage(3, 3, makeCompactHeader(3), [mainBlocks[3], mainBlocks[4]], [langBlock, intBlock]));

	sheet.replaceWith(stack);
})();
</script>
<?php endif; ?>
<?php if (!$isPrintMode): ?>
<script defer src="/packages/bennyd/portfolio/dist/portfolio.js"></script>
<?php endif; ?>
</body>
</html>
