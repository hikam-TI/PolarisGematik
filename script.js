// ========== FIRST SECTION - PARALLAX SCROLL EFFECT ==========
let stars = document.getElementById('stars');
let moon = document.getElementById('moon');
let mountains_behind = document.getElementById('mountains_behind');
let text = document.getElementById('text');
let btn = document.getElementById('btn');
let mountains_front = document.getElementById('mountains_front');

window.addEventListener('scroll', function() {
  let value = window.scrollY;
  
  // Only apply parallax effect when in first section
  if (value < window.innerHeight) {
    if (stars) stars.style.left = value * 0.25 + 'px';
    if (moon) moon.style.top = value * 1.05 + 'px';
    if (mountains_behind) mountains_behind.style.top = value * 0.5 + 'px';
    if (mountains_front) mountains_front.style.top = value * 0 + 'px';
    if (text) {
      text.style.marginRight = value * 4 + 'px';
      text.style.marginTop = value * 1.5 + 'px';
    }
    if (btn) btn.style.marginTop = value * 1.5 + 'px';
  }
});

// ========== SECOND SECTION - CAROUSEL ==========
let nextButton = document.getElementById('next');
let prevButton = document.getElementById('prev');
let carousel = document.querySelector('.carousel');
let listHTML = document.querySelector('.carousel .list');
let seeMoreButtons = document.querySelectorAll('.seeMore');
let backButton = document.getElementById('back');

if (nextButton) {
  nextButton.onclick = function() {
    showSlider('next');
  }
}

if (prevButton) {
  prevButton.onclick = function() {
    showSlider('prev');
  }
}

let unAcceptClick;
const showSlider = (type) => {
  nextButton.style.pointerEvents = 'none';
  prevButton.style.pointerEvents = 'none';

  carousel.classList.remove('next', 'prev');
  let items = document.querySelectorAll('.carousel .list .item');
  
  if (type === 'next') {
    listHTML.appendChild(items[0]);
    carousel.classList.add('next');
  } else {
    listHTML.prepend(items[items.length - 1]);
    carousel.classList.add('prev');
  }
  
  clearTimeout(unAcceptClick);
  unAcceptClick = setTimeout(() => {
    nextButton.style.pointerEvents = 'auto';
    prevButton.style.pointerEvents = 'auto';
  }, 2000);
}

if (seeMoreButtons) {
  seeMoreButtons.forEach((button) => {
    button.onclick = function() {
      carousel.classList.remove('next', 'prev');
      carousel.classList.add('showDetail');
    }
  });
}

if (backButton) {
  backButton.onclick = function() {
    carousel.classList.remove('showDetail');
  }
}

// ========== THIRD SECTION - WEBGL DISPLACEMENT SLIDER ==========
const displacementSlider = function(opts) {
  let vertex = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  let fragment = `
    varying vec2 vUv;
    uniform sampler2D currentImage;
    uniform sampler2D nextImage;
    uniform float dispFactor;

    void main() {
      vec2 uv = vUv;
      vec4 _currentImage;
      vec4 _nextImage;
      float intensity = 0.3;

      vec4 orig1 = texture2D(currentImage, uv);
      vec4 orig2 = texture2D(nextImage, uv);
      
      _currentImage = texture2D(currentImage, vec2(uv.x, uv.y + dispFactor * (orig2 * intensity)));
      _nextImage = texture2D(nextImage, vec2(uv.x, uv.y + (1.0 - dispFactor) * (orig1 * intensity)));

      vec4 finalTexture = mix(_currentImage, _nextImage, dispFactor);
      gl_FragColor = finalTexture;
    }
  `;

  let images = opts.images;
  let sliderImages = [];
  let canvasWidth = images[0].clientWidth;
  let canvasHeight = images[0].clientHeight;
  let parent = opts.parent;
  let renderWidth = Math.max(document.documentElement.clientWidth, window.innerWidth || 0);
  let renderHeight = Math.max(document.documentElement.clientHeight, window.innerHeight || 0);

  let renderW, renderH;

  if (renderWidth > canvasWidth) {
    renderW = renderWidth;
  } else {
    renderW = canvasWidth;
  }

  renderH = canvasHeight;

  let renderer = new THREE.WebGLRenderer({
    antialias: false
  });

  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setClearColor(0x23272A, 1.0);
  renderer.setSize(renderW, renderH);
  parent.appendChild(renderer.domElement);

  let loader = new THREE.TextureLoader();
  loader.crossOrigin = "anonymous";

  images.forEach(img => {
    let image = loader.load(img.getAttribute('src') + '?v=' + Date.now());
    image.magFilter = image.minFilter = THREE.LinearFilter;
    image.anisotropy = renderer.capabilities.getMaxAnisotropy();
    sliderImages.push(image);
  });

  let scene = new THREE.Scene();
  scene.background = new THREE.Color(0x23272A);
  
  let camera = new THREE.OrthographicCamera(
    renderWidth / -2,
    renderWidth / 2,
    renderHeight / 2,
    renderHeight / -2,
    1,
    1000
  );

  camera.position.z = 1;

  let mat = new THREE.ShaderMaterial({
    uniforms: {
      dispFactor: { type: "f", value: 0.0 },
      currentImage: { type: "t", value: sliderImages[0] },
      nextImage: { type: "t", value: sliderImages[1] }
    },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    opacity: 1.0
  });

  let geometry = new THREE.PlaneBufferGeometry(
    parent.offsetWidth,
    parent.offsetHeight,
    1
  );

  let object = new THREE.Mesh(geometry, mat);
  object.position.set(0, 0, 0);
  scene.add(object);

  let addEvents = function() {
    let pagButtons = Array.from(document.getElementById('pagination').querySelectorAll('button'));
    let isAnimating = false;

    pagButtons.forEach(el => {
      el.addEventListener('click', function() {
        if (!isAnimating) {
          isAnimating = true;

          document.getElementById('pagination').querySelectorAll('.active')[0].className = '';
          this.className = 'active';

          let slideId = parseInt(this.dataset.slide, 10);

          mat.uniforms.nextImage.value = sliderImages[slideId];
          mat.uniforms.nextImage.needsUpdate = true;

          TweenLite.to(mat.uniforms.dispFactor, 1, {
            value: 1,
            ease: 'Expo.easeInOut',
            onComplete: function() {
              mat.uniforms.currentImage.value = sliderImages[slideId];
              mat.uniforms.currentImage.needsUpdate = true;
              mat.uniforms.dispFactor.value = 0.0;
              isAnimating = false;
            }
          });

          let slideTitleEl = document.getElementById('slide-title');
          let slideStatusEl = document.getElementById('slide-status');
          let nextSlideTitle = document.querySelectorAll(`[data-slide-title="${slideId}"]`)[0].innerHTML;
          let nextSlideStatus = document.querySelectorAll(`[data-slide-status="${slideId}"]`)[0].innerHTML;

          TweenLite.fromTo(slideTitleEl, 0.5, {
            autoAlpha: 1,
            y: 0
          }, {
            autoAlpha: 0,
            y: 20,
            ease: 'Expo.easeIn',
            onComplete: function() {
              slideTitleEl.innerHTML = nextSlideTitle;
              TweenLite.to(slideTitleEl, 0.5, {
                autoAlpha: 1,
                y: 0
              });
            }
          });

          TweenLite.fromTo(slideStatusEl, 0.5, {
            autoAlpha: 1,
            y: 0
          }, {
            autoAlpha: 0,
            y: 20,
            ease: 'Expo.easeIn',
            onComplete: function() {
              slideStatusEl.innerHTML = nextSlideStatus;
              TweenLite.to(slideStatusEl, 0.5, {
                autoAlpha: 1,
                y: 0,
                delay: 0.1
              });
            }
          });
        }
      });
    });
  };

  addEvents();

  window.addEventListener('resize', function(e) {
    renderer.setSize(renderW, renderH);
  });

  let animate = function() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
  };
  
  animate();
};

// Initialize WebGL slider when images are loaded
if (typeof imagesLoaded !== 'undefined') {
  imagesLoaded(document.querySelectorAll('#slider img'), () => {
    const el = document.getElementById('slider');
    if (el) {
      const imgs = Array.from(el.querySelectorAll('img'));
      new displacementSlider({
        parent: el,
        images: imgs
      });
    }
  });
}

// ========== SMOOTH SCROLL FOR NAVIGATION ==========
document.querySelectorAll('header a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  });
});

// ========== ACTIVE NAV LINK ON SCROLL ==========
window.addEventListener('scroll', function() {
  let sections = document.querySelectorAll('section[id]');
  let scrollY = window.pageYOffset;

  sections.forEach(current => {
    const sectionHeight = current.offsetHeight;
    const sectionTop = current.offsetTop - 100;
    const sectionId = current.getAttribute('id');
    
    if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
      document.querySelectorAll('header a').forEach(link => {
        link.classList.remove('active');
      });
      
      const activeLink = document.querySelector(`header a[href="#${sectionId}"]`);
      if (activeLink) {
        activeLink.classList.add('active');
      }
    }
  });
});