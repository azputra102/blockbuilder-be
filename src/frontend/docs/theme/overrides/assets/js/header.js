// Custom Header Navigation - MkDocs Material Style
(function() {
  'use strict';
  
  // Custom header creation
  function createCustomHeader() {
    const header = document.querySelector('.md-header');
    const headerInner = document.querySelector('.md-header__inner');
    
    if (!header || !headerInner) {
      return;
    }
    
    // If custom nav already exists, don't recreate
    if (headerInner.querySelector('.custom-header-nav')) {
      return;
    }
    
    // Navigation links based on mkdocs.yml nav structure
    const navLinks = [
      { text: 'Home', href: '/' },
      { text: 'Authentication', href: 'guides/authentication/login.html' },
      { text: 'Block Management', href: 'guides/block/create-block.html' },
      { text: 'Crew Management', href: 'guides/crew/create-crew.html' },
      { text: 'Pillar Management', href: 'guides/pillar/create-pillar.html' },
      { text: 'Chainage Management', href: 'guides/chainage/create-chainage.html' },
      { text: 'Monorail Chainage', href: 'guides/chainage/monorail-add-chainage.html' },
      { text: 'Task Management', href: 'guides/task/create-task.html' },
      { text: 'Task Template', href: 'guides/task-template/create-template.html' }
    ];
    
    // Get current path for active state
    const currentPath = window.location.pathname;
    
    // Create custom nav HTML
    const customNav = document.createElement('nav');
    customNav.className = 'custom-header-nav';
    customNav.innerHTML = `
      <div class="custom-header-left">
        <a href="/" class="custom-logo">
          <span class="logo-icon">mos</span>
          <span class="logo-text">| BlockBuilder</span>
        </a>
      </div>
      <div class="custom-header-center">
        ${navLinks.map(link => {
          const isActive = currentPath === link.href || 
                          (link.href !== '/' && currentPath.includes(link.href));
          return `<a href="${link.href}" class="custom-nav-link ${isActive ? 'active' : ''}">${link.text}</a>`;
        }).join('')}
      </div>
      <div class="custom-header-right">
        <button class="custom-menu-toggle" aria-label="Toggle menu">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
          </svg>
        </button>
        <span class="custom-header-source">Block-Builder-Frontend</span>
      </div>
      <div class="custom-mobile-menu">
        ${navLinks.map(link => {
          const isActive = currentPath === link.href || 
                          (link.href !== '/' && currentPath.includes(link.href));
          return `<a href="${link.href}" class="custom-nav-link ${isActive ? 'active' : ''}">${link.text}</a>`;
        }).join('')}
      </div>
    `;
    
    // Insert custom nav
    headerInner.innerHTML = '';
    headerInner.appendChild(customNav);
    
    // Mobile menu toggle
    const menuToggle = headerInner.querySelector('.custom-menu-toggle');
    const mobileMenu = headerInner.querySelector('.custom-mobile-menu');
    
    if (menuToggle && mobileMenu) {
      menuToggle.addEventListener('click', () => {
        mobileMenu.classList.toggle('active');
        const isOpen = mobileMenu.classList.contains('active');
        menuToggle.setAttribute('aria-expanded', isOpen);
        
        // Update icon
        if (isOpen) {
          menuToggle.innerHTML = `
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          `;
        } else {
          menuToggle.innerHTML = `
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
            </svg>
          `;
        }
      });
      
      // Close mobile menu when clicking outside
      document.addEventListener('click', (e) => {
        if (!headerInner.contains(e.target) && mobileMenu.classList.contains('active')) {
          mobileMenu.classList.remove('active');
          menuToggle.setAttribute('aria-expanded', 'false');
          menuToggle.innerHTML = `
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
            </svg>
          `;
        }
      });
      
      // Close mobile menu when clicking a link
      mobileMenu.querySelectorAll('.custom-nav-link').forEach(link => {
        link.addEventListener('click', () => {
          mobileMenu.classList.remove('active');
          menuToggle.setAttribute('aria-expanded', 'false');
          menuToggle.innerHTML = `
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
            </svg>
          `;
        });
      });
    }
  }
  
  function initCustomHeader() {
    const header = document.querySelector('.md-header');
    if (header) {
      // Try to create custom header immediately and with delays
      createCustomHeader();
      
      // Also try after a short delay
      setTimeout(() => {
        createCustomHeader();
      }, 100);
      
      // And after longer delay in case header loads slowly
      setTimeout(() => {
        createCustomHeader();
      }, 500);
      
      // Watch for header changes
      const observer = new MutationObserver(() => {
        createCustomHeader();
      });
      
      observer.observe(header, {
        childList: true,
        subtree: true
      });
    }
  }
  
  // Run immediately and on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCustomHeader);
  } else {
    initCustomHeader();
  }
  
  // Also run after window load
  window.addEventListener('load', () => {
    setTimeout(initCustomHeader, 100);
  });
})();

