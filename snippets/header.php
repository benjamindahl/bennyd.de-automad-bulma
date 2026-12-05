<?php defined('AUTOMAD') or die('Direct access not permitted!'); ?>
<!doctype html>
<html lang="@{ :lang | def('de') }">
<head>
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<?php if (substr(AM_VERSION, 0, 1) == '1') { ?>
		<@ set {
			metaTitle: "@{ sitename } / @{ title | def ('404') }"
		} @>
		<title>@{ metaTitle | stripTags }</title>
		<@ Automad/MetaTags {
			description: @{ textTeaser | stripTags },
			ogTitle: @{ metaTitle | stripTags },
			ogDescription: @{ textTeaser | stripTags },
			ogImage: @{ ogImage },
			twitterCard: 'summary_large_image'
		} @>
	<?php } ?>
	<@ with @{ favicon } @><link href="@{ :file }" rel="shortcut icon" type="image/x-icon" /><@ end @>
	<@ with @{ appleTouchIcon } @><link href="@{ :file }" rel="apple-touch-icon" /><@ end @>
	<script defer src="https://use.fontawesome.com/releases/v5.6.3/js/all.js" integrity="sha384-EIHISlAOj4zgYieurP0SdoiBYfGJKkgWedPHH4jCzpCXLmzVsw1ouK59MuUtP4a1" crossorigin="anonymous"></script>
	<link rel="stylesheet" href="@{ bulmaCss | def ('/packages/bennyd/portfolio/dist/bulma.min.css') }" />
	<link rel="stylesheet" href="/packages/bennyd/portfolio/dist/bulma-carousel.min.css" />
	<link rel="stylesheet" href="/packages/bennyd/portfolio/dist/portfolio.css" />
	<@ if @{ :template | def(@{ template }) | match ('/(blog|post)/') } @>
		<link rel="stylesheet" href="/packages/bennyd/portfolio/dist/bulma-timeline.min.css" />
	<@ end @>
	@{ itemsHeader }
</head>

<body>
	
