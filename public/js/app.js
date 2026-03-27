// ============================================
// APP - General UI interactions
// ============================================

// Mobile menu
function openMobileMenu() {
  document.getElementById('mobileSidebar').classList.add('open');
  document.getElementById('mobileOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeMobileMenu() {
  document.getElementById('mobileSidebar').classList.remove('open');
  document.getElementById('mobileOverlay').classList.remove('active');
  document.body.style.overflow = '';
}

// Phone mask
document.addEventListener('DOMContentLoaded', () => {
  const phoneInput = document.getElementById('clienteTelefone');
  if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
      let v = e.target.value.replace(/\D/g, '');
      if (v.length > 11) v = v.slice(0, 11);
      if (v.length > 6) {
        v = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
      } else if (v.length > 2) {
        v = `(${v.slice(0,2)}) ${v.slice(2)}`;
      }
      e.target.value = v;
    });
  }
});
