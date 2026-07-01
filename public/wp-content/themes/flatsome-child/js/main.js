
/* ==========================================================================
   验证码模态框强制显示
   ========================================================================== */
(function($){

  function ensureTurnstile(cb){
    // turnstile API 没加载就先加载
    if (window.turnstile) return cb();

    // 防止重复插入
    if (document.querySelector('script[data-ts-api]')) return;

    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.defer = true;
    s.dataset.tsApi = "1";
    s.onload = cb;
    document.head.appendChild(s);
  }

  function renderTurnstileIn(root){
    if (!window.turnstile) return;

    $(root).find('.cf-turnstile').each(function(){
      var el = this;

      // 只在“没出现 iframe”的情况下渲染（出现 iframe 说明已经渲染过了）
      if (el.querySelector('iframe')) return;

      // 灯箱刚打开时最适合渲染，先确保可见
      var visible = !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
      if (!visible) return;

      // 关键：你容器里有 hidden input，会导致你以前的 innerHTML 判断失败
      // 所以这里直接清空再 render
      el.innerHTML = '';

      var sitekey = el.getAttribute('data-sitekey');
      try {
        var widgetId = turnstile.render(el, { sitekey: sitekey });
        el.dataset.tsWidgetId = widgetId; // 记录一下（可选）
      } catch(e) {
        // 有时第一次会抛错，稍后再试一次
        setTimeout(function(){
          try {
            el.innerHTML = '';
            turnstile.render(el, { sitekey: sitekey });
          } catch(e2){}
        }, 200);
      }
    });
  }

  function rerenderInLightbox(){
    var root = document.querySelector('.mfp-content') || document;
    ensureTurnstile(function(){
      // 给灯箱一点时间完成显示/动画
      setTimeout(function(){ renderTurnstileIn(root); }, 80);
    });
  }

  // Magnific Popup 事件（Flatsome 灯箱）
  $(document).on('mfpOpen mfpChange mfpContentLoad', rerenderInLightbox);

})(jQuery);


/* ==========================================================================
   Youtube强制国内服务器显示
   ========================================================================== */
   
jQuery(function ($) {

  const $blocks = $('.video.video-fit p');
  if (!$blocks.length) return;

  $blocks.each(function () {

    const $p = $(this);
    const url = $.trim($p.text());
    if (!url) return;

    // 支持 youtube.com / youtu.be
    const match = url.match(/(?:v=|\.be\/)([A-Za-z0-9_-]{6,})/);
    if (!match) return;

    const videoId = match[1];
    const $wrapper = $p.closest('.video');
    if (!$wrapper.length) return;

    $wrapper
      .css({
        position: 'relative'
      })
      .html(`
        <iframe
          src="https://www.youtube.com/embed/${videoId}?rel=0&showinfo=0"
          loading="lazy"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen
          style="position:absolute; inset:0; width:100%; height:100%;">
        </iframe>
      `);

  });

});
