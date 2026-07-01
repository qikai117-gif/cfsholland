
// ==================== 评论滚动，手机端自动1行1个 ====================
jQuery(function ($) {

  function rebuildListCMobile() {

    // 只在 mobile 执行
    if (window.innerWidth > 768) return;

    const $slider = $('.list-comment .slider');
    if (!$slider.length) return;

    const flkty = $slider.data('flickity');

    // 1️⃣ 如果 Flickity 已存在，先销毁
    if (flkty) {
      flkty.destroy();
    }

    // 2️⃣ 找真正的 cell（原本的 col）
    const $cells = $slider.find('.item');
    if (!$cells.length) return;

    // 3️⃣ 清空 slider 内容
    $slider.empty();

    // 4️⃣ mobile：每个 col 包一层 row
    $cells.each(function () {
      const $row = $('<div class="row row-small align-equal"></div>');
      $row.append(this);
      $slider.append($row);
    });

    // 5️⃣ 重新初始化 Flickity
    $slider.flickity({
      cellAlign: 'left',
      contain: true,
      wrapAround: true,
      adaptiveHeight: true,
      imagesLoaded: true,
      prevNextButtons: true,
      pageDots: true,
      draggable: true
    });
  }

  // 页面加载执行
  rebuildListCMobile();

  // 防止横竖屏 / resize 出问题（简单节流）
  let resizeTimer = null;
  $(window).on('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuildListCMobile, 300);
  });

});



// ==================== 轮播图片整行滚动/左右 ====================
jQuery(document).ready(function ($) {

  function initAutoLogoSlider($el, index) {
    // 防止重复初始化
    if ($el.data('autoLogoSliderInit')) return;
    $el.data('autoLogoSliderInit', true);

    const isRight = $el.hasClass('slider-img-r');
    const speed = 1; // 每帧移动的像素数，数值越大滚动越快

    // 清理 Flatsome 栅格类
    const removeCols = (i, className) =>
      (className.match(/\b(col|medium-\d+|small-\d+|large-\d+)\b/g) || []).join(' ');

    $el.removeClass(removeCols);
    let $slides = $el.children();
    $slides.each(function () {
      $(this).removeClass(removeCols).removeAttr('id');
    });

    // 创建容器结构
    const wrapperId = 'auto-logo-slider-wrapper-' + index;

    if (!$el.parent().hasClass('auto-logo-slider-outer')) {
      $el
        .addClass('auto-logo-slider-container')
        .wrap('<div class="auto-logo-slider-outer"></div>');

      $slides.wrapAll('<div class="auto-logo-slider-wrapper" id="' + wrapperId + '"></div>');
      $slides.addClass('auto-logo-slider-item');
    }

    const $wrapper = $('#' + wrapperId);

    // 克隆内容以实现无缝循环
    function cloneSlides() {
      const $original = $wrapper.children('.auto-logo-slider-item');
      const $clone1 = $original.clone(true).addClass('auto-logo-cloned');
      const $clone2 = $original.clone(true).addClass('auto-logo-cloned');

      $wrapper.append($clone1);
      $wrapper.append($clone2);
    }

    cloneSlides();

    // 动画控制变量
    let position = 0;
    let isPaused = false;
    let animationId = null;

    // 获取wrapper总宽度
    function getWrapperWidth() {
      let totalWidth = 0;
      $wrapper.children('.auto-logo-slider-item:not(.auto-logo-cloned)').each(function() {
        totalWidth += $(this).outerWidth(true);
      });
      return totalWidth;
    }

    const wrapperWidth = getWrapperWidth();

    // 设置初始位置
    if (isRight) {
      position = -wrapperWidth; // 向右滚动从负位置开始
      $wrapper.css('transform', 'translateX(' + position + 'px)');
    }

    // 动画函数
    function animate() {
      if (!isPaused) {
        if (isRight) {
          // 向右滚动
          position += speed;
          if (position >= 0) {
            position = -wrapperWidth;
          }
          $wrapper.css('transform', 'translateX(' + position + 'px)');
        } else {
          // 向左滚动
          position -= speed;
          if (Math.abs(position) >= wrapperWidth) {
            position = 0;
          }
          $wrapper.css('transform', 'translateX(' + position + 'px)');
        }
      }

      animationId = requestAnimationFrame(animate);
    }

    // 启动动画
    animate();

    // Hover 事件
    const $container = $el.parent('.auto-logo-slider-outer');

    $container.on('mouseenter', function() {
      isPaused = true;
    });

    $container.on('mouseleave', function() {
      isPaused = false;
    });

    // 保存控制函数，方便后续销毁
    $el.data('autoLogoSliderControl', {
      pause: function() { isPaused = true; },
      resume: function() { isPaused = false; },
      destroy: function() {
        if (animationId) {
          cancelAnimationFrame(animationId);
        }
      }
    });
  }

  // 初始化所有滚动容器
  $('.slider-img-l, .slider-img-r').each(function(index) {
    initAutoLogoSlider($(this), index);
  });

});




// ==================== slider-logo-l 向左滚动（不足也滚动，不凑整行） ====================
jQuery(document).ready(function ($) {
  $('.slider-logo-l').each(function (index) {
    const $this = $(this);
    if ($this.hasClass('swiper-initialized')) return;

    // 移除 Flatsome 栅格类
    $this.removeClass(function (i, className) {
      return (className.match(/\b(col|medium-\d+|small-\d+|large-\d+)\b/g) || []).join(' ');
    });

    let $slides = $this.children();

    $slides.each(function () {
      $(this)
        .removeClass(function (i, className) {
          return (className.match(/\b(col|medium-\d+|small-\d+|large-\d+)\b/g) || []).join(' ');
        })
        .removeAttr('id');
    });

    const swiperClass = 'slider-logo-l-swiper-' + index;

    $this
      .addClass('swiper ' + swiperClass)
      .wrap('<div class="swiper-container-outer" style="width:100vw;max-width:100vw;overflow:hidden;"></div>');

    $slides.wrapAll('<div class="swiper-wrapper"></div>');
    $slides.addClass('swiper-slide');

    const $wrapper = $this.find('.swiper-wrapper');

    // ====== 不足也滚动：自动复制 slide ======
    function fillSlides() {
      const containerWidth = $this.outerWidth();
      let wrapperWidth = 0;

      $wrapper.children().each(function () {
        wrapperWidth += $(this).outerWidth(true);
      });

      if (wrapperWidth === 0) return;

      while (wrapperWidth < containerWidth * 2) {
        $wrapper.children().each(function () {
          const $clone = $(this).clone(true);
          $clone.removeAttr('id');
          $wrapper.append($clone);
          wrapperWidth += $clone.outerWidth(true);
        });
      }
    }

    fillSlides();

    // 初始化 Swiper（向左滚）
    new Swiper('.' + swiperClass, {
      speed: 6000,
      loop: true,
      slidesPerView: 'auto',
      spaceBetween: 0,
      allowTouchMove: false,
      simulateTouch: false,
      freeMode: {
        enabled: true,
        momentum: false,
        sticky: false
      },
      autoplay: {
        delay: 0,
        disableOnInteraction: false,
        pauseOnMouseEnter: false
      }
    });
  });
});







// ==================== slider-logo-r 向左滚动（不足也滚动，不凑整行） ====================
jQuery(document).ready(function ($) {
  $('.slider-logo-r').each(function (index) {
    const $this = $(this);
    if ($this.hasClass('swiper-initialized')) return;

    // 移除 Flatsome 栅格类
    $this.removeClass(function (i, className) {
      return (className.match(/\b(col|medium-\d+|small-\d+|large-\d+)\b/g) || []).join(' ');
    });

    let $slides = $this.children();

    $slides.each(function () {
      $(this)
        .removeClass(function (i, className) {
          return (className.match(/\b(col|medium-\d+|small-\d+|large-\d+)\b/g) || []).join(' ');
        })
        .removeAttr('id');
    });

    const swiperClass = 'slider-logo-r-swiper-' + index;

    $this
      .addClass('swiper ' + swiperClass)
      .wrap('<div class="swiper-container-outer" style="width:100vw;max-width:100vw;overflow:hidden;"></div>');

    $slides.wrapAll('<div class="swiper-wrapper"></div>');
    $slides.addClass('swiper-slide');

    const $wrapper = $this.find('.swiper-wrapper');

    // ====== 关键：不足也滚动，自动复制 slide 填满并超出容器 ======
    function fillSlides() {
      const containerWidth = $this.outerWidth();
      let wrapperWidth = 0;

      $wrapper.children().each(function () {
        wrapperWidth += $(this).outerWidth(true);
      });

      if (wrapperWidth === 0) return;

      // 至少填充到 2 倍容器宽，确保 loop + freeMode 连续滚动
      while (wrapperWidth < containerWidth * 2) {
        $wrapper.children().each(function () {
          const $clone = $(this).clone(true);
          $clone.removeAttr('id');
          $wrapper.append($clone);
          wrapperWidth += $clone.outerWidth(true);
        });
      }
    }

    fillSlides();

    // 初始化 Swiper（左滚）
    new Swiper('.' + swiperClass, {
      speed: 6000,
      loop: true,
      freeMode: {
        enabled: true,
        momentum: false,
        sticky: false
      },
      slidesPerView: 'auto',
      spaceBetween: 0,
      simulateTouch: false,
      allowTouchMove: false,
      autoplay: {
        delay: 0,
        disableOnInteraction: false,
        pauseOnMouseEnter: false
      }
    });
  });
});







// 证书

jQuery(document).ready(function ($) {
  $('.list-3').each(function (index) {
    const $this = $(this);
    if ($this.hasClass('swiper-initialized')) return;

    // 保留 .row 类，只移除 .col 类
    $this.removeClass(function (index, className) {
      return (className.match(/\b(col|medium-\d+|small-\d+|large-\d+)\b/g) || []).join(' ');
    });

    // 直接把所有子元素包为swiper-slide，且去除子元素的flatsome栅格类和ID
    const slides = $this.children();
    slides.each(function () {
      $(this).removeClass(function (index, className) {
        return (className.match(/\b(col|medium-\d+|small-\d+|large-\d+)\b/g) || []).join(' ');
      });
      // 移除ID属性
      $(this).removeAttr('id');
    });

    // 唯一类名防止冲突
    const swiperClass = 'l3-mySwiper-' + index;
    const prevClass = 'l3-swiper-button-prev-' + index;
    const nextClass = 'l3-swiper-button-next-' + index;
    const paginationClass = 'l3-swiper-pagination-' + index;

    $this.addClass('swiper ' + swiperClass).wrap('<div class="swiper-container-outer"></div>');

    slides.wrapAll('<div class="swiper-wrapper"></div>');
    slides.addClass('swiper-slide');

    // 添加按钮与分页
    $this.parent().append(`
      <div class="swiper-button-prev ${prevClass} swiper-button"></div>
      <div class="swiper-button-next ${nextClass} swiper-button"></div>
      <div class="swiper-pagination ${paginationClass}"></div>
    `);

    // 初始化 Swiper 轮播实例
    const swiperInstance = new Swiper('.' + swiperClass, {
      // ==================== 基础显示配置 ====================
      slidesPerView: 5, // 同时显示5个幻灯片
      spaceBetween: 0, // 幻灯片之间的间距20px
      centeredSlides: true, // 居中显示当前激活的幻灯片
      loop: true, // 启用循环播放
      initialSlide: 2, // 从第3张幻灯片开始显示（索引从0开始）
      
      // ==================== 触摸和拖拽配置 ====================
      simulateTouch: true, // 启用触摸模拟（桌面端鼠标拖拽）
      allowTouchMove: true, // 允许触摸移动
      touchRatio: 1, // 触摸灵敏度为1（标准）
      touchAngle: 45, // 触摸角度45度（允许斜向滑动）
      grabCursor: true, // 鼠标悬停时显示抓取光标
      
      // ==================== 自动播放配置 ====================
      autoplay: {
        delay: 16000, // 每3秒自动切换一次
        disableOnInteraction: false, // 用户交互后不停止自动播放
        pauseOnMouseEnter: false // 鼠标悬停时不暂停自动播放
      },
      
      // ==================== 分页器配置 ====================
      pagination: {
        el: '.' + paginationClass, // 分页器容器元素
        clickable: true, // 分页器可点击
        type: 'bullets' // 分页器类型为圆点
      },
      
      // ==================== 导航按钮配置 ====================
      navigation: {
        nextEl: '.' + nextClass, // 下一个按钮元素
        prevEl: '.' + prevClass // 上一个按钮元素
      },
      
      // ==================== 响应式断点配置 ====================
      breakpoints: {
        768: { // 屏幕宽度小于768px时（移动端）
          slidesPerView: 4, // 显示4个幻灯片
          spaceBetween: 15, // 间距调整为15px
          initialSlide: 1 // 从第2张开始显示
        }
      }
    });

    // 动态高度设置函数
    const calculateHeight = () => {
      const $slides = $this.find('.swiper-slide');
      if (!$slides.length) return;
      const width = $slides.first()[0].getBoundingClientRect().width;
      const height = Math.round(width / (16 / 9));
      $slides.each(function () {
        this.style.height = height + 'px';
      });
    };

    // 首次触发 + 窗口变更触发
    calculateHeight();
    $(window).on('resize', calculateHeight);
  });
});
