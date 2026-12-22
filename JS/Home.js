
// CARRUZEL LOGICA
document.addEventListener('DOMContentLoaded', () => {
  const track = document.getElementById('slidesTrack');
  const slides = document.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.dot');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  let currentIndex = 0;
  let autoPlayInterval = null;

  function updateCarousel(targetIndex) {
    // Mantiene el índice dentro de los límites (0 a 2) en ciclo infinito
    currentIndex = (targetIndex + slides.length) % slides.length;

    // Desplaza la pista horizontalmente (-0%, -100%, -200%)
    track.style.transform = `translateX(-${currentIndex * 100}%)`;

    // Activa solo el slide actual para disparar el zoom y la entrada escalonada
    slides.forEach((slide, idx) => {
      slide.classList.toggle('active', idx === currentIndex);
    });

    // Sincroniza el punto activo debajo del carrusel
    dots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === currentIndex);
    });
  }

  // Avance automático cada 5.5 segundos (se reinicia al interactuar manualmente)
  function startAutoPlay() {
    clearInterval(autoPlayInterval);
    autoPlayInterval = setInterval(() => {
      updateCarousel(currentIndex + 1);
    }, 5500);
  }

  prevBtn.addEventListener('click', () => {
    updateCarousel(currentIndex - 1);
    startAutoPlay();
  });

  nextBtn.addEventListener('click', () => {
    updateCarousel(currentIndex + 1);
    startAutoPlay();
  });

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      updateCarousel(Number(dot.dataset.index));
      startAutoPlay();
    });
  });

  startAutoPlay();
});


//Logica seccion prqu nsotros 

// Navegación directa a nosotros.html al hacer clic en "LEER MÁS"
document.addEventListener('DOMContentLoaded', () => {
  const btnLeerMas = document.getElementById('btnLeerMasWhyUs');

  if (btnLeerMas) {
    btnLeerMas.addEventListener('click', () => {
      // Guarda el origen de navegación por si nosotros.html desea resaltarlo
      sessionStorage.setItem('origen_navegacion', 'por-que-nosotros');
    });
  }
});


// Logica 8  SECCIÓN GALERÍA DE VEHÍCULOS

document.addEventListener('DOMContentLoaded', () => {
  const wTrack = document.getElementById('workshopTrack');
  const wSlides = document.querySelectorAll('.w-slide');
  const wDots = document.querySelectorAll('.w-dot');

  let wIndex = 0;
  let wTimer = null;

  function updateWorkshopGallery(targetIndex) {
    // Mantiene el índice en ciclo infinito (0 a 7)
    wIndex = (targetIndex + wSlides.length) % wSlides.length;

    // 1. Desplaza la pista horizontalmente (-0%, -100%, -200%, ..., -700%)
    wTrack.style.transform = `translateX(-${wIndex * 100}%)`;

    // 2. Activa solo el slide visible para disparar su zoom suave
    wSlides.forEach((slide, idx) => {
      slide.classList.toggle('active', idx === wIndex);
    });

    // 3. Marca el punto oscuro activo arriba al centro
    wDots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === wIndex);
    });
  }

  // Avance automático cada 5 segundos
  function startWorkshopAutoPlay() {
    clearInterval(wTimer);
    wTimer = setInterval(() => {
      updateWorkshopGallery(wIndex + 1);
    }, 5000);
  }

  // Permite hacer clic en cualquiera de los 8 puntos de arriba para deslizar a esa foto
  wDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      updateWorkshopGallery(Number(dot.dataset.windex));
      startWorkshopAutoPlay();
    });
  });

  // Inicia el movimiento automático
  startWorkshopAutoPlay();
});