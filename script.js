/**
 * Budget Tracker Application - Complete Fixed Version
 * A stateless SPA with IndexedDB persistence for personal finance management
 * Following Apple-inspired design principles with feathericons and WCAG AA compliance
 */

class BudgetTracker {
  constructor() {
    this.db = null;
    this.transactions = [];
    this.categories = {
      income: ['Salary', 'Freelance', 'Investment', 'Business', 'Rental Income', 'Other Income'],
      expense: ['Food & Dining', 'Transportation', 'Entertainment', 'Shopping', 'Bills & Utilities', 'Healthcare', 'Education', 'Travel', 'Insurance', 'Other Expense']
    };
    
    // Performance tracking
    this.performanceStart = performance.now();
    
    this.init();
  }

  /**
   * Initialize the application
   */
  async init() {
    try {
      await this.initDB();
      this.initEventListeners();
      this.initTheme();
      this.initForm();
      this.populateFilterCategories();
      await this.loadTransactions();
      this.updateSummary();
      this.renderTransactions();
      
      // Log initialization time for performance monitoring
      const initTime = performance.now() - this.performanceStart;
      console.log(`Budget Tracker initialized in ${initTime.toFixed(2)}ms`);
      
      // Check performance budget
      if (initTime > 2000) {
        console.warn(`Initialization exceeded 2s budget: ${initTime.toFixed(2)}ms`);
      }
    } catch (error) {
      console.error('Failed to initialize Budget Tracker:', error);
      this.showToast('Failed to initialize app. Please refresh the page.', 'error');
    }
  }

  /**
   * Initialize IndexedDB with proper error handling
   */
  async initDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('BudgetTrackerDB', 1);
      
      request.onerror = () => {
        console.error('IndexedDB error:', request.error);
        reject(new Error('Failed to open database'));
      };
      
      request.onsuccess = () => {
        this.db = request.result;
        
        // Handle database errors during usage
        this.db.onerror = (event) => {
          console.error('Database error:', event.target.errorCode);
        };
        
        resolve();
      };
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Create transactions object store if it doesn't exist
        if (!db.objectStoreNames.contains('transactions')) {
          const store = db.createObjectStore('transactions', { 
            keyPath: 'id', 
            autoIncrement: true 
          });
          
          // Create indexes for efficient querying
          store.createIndex('type', 'type', { unique: false });
          store.createIndex('category', 'category', { unique: false });
          store.createIndex('date', 'date', { unique: false });
          store.createIndex('amount', 'amount', { unique: false });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  /**
   * Initialize event listeners with performance monitoring
   */
  initEventListeners() {
    // Theme toggle
    const themeToggle = document.querySelector('.theme-toggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', () => this.toggleTheme());
    }
    
    // Transaction form submission
    const transactionForm = document.getElementById('transactionForm');
    if (transactionForm) {
      transactionForm.addEventListener('submit', (e) => this.handleTransactionSubmit(e));
    }
    
    // Transaction type change to update categories
    const transactionType = document.getElementById('transactionType');
    if (transactionType) {
      transactionType.addEventListener('change', (e) => this.updateCategoryOptions(e.target.value));
    }
    
    // Filter controls
    const filterType = document.getElementById('filterType');
    const filterCategory = document.getElementById('filterCategory');
    const filterPeriod = document.getElementById('filterPeriod');
    const clearFilters = document.getElementById('clearFilters');
    
    if (filterType) filterType.addEventListener('change', () => this.applyFilters());
    if (filterCategory) filterCategory.addEventListener('change', () => this.applyFilters());
    if (filterPeriod) filterPeriod.addEventListener('change', () => this.applyFilters());
    if (clearFilters) clearFilters.addEventListener('click', () => this.clearFilters());
    
    // Performance monitoring for input feedback (100ms budget)
    const inputs = document.querySelectorAll('input, select');
    inputs.forEach(input => {
      input.addEventListener('input', () => {
        const feedbackStart = performance.now();
        
        // Provide immediate visual feedback
        input.classList.add('focused');
        input.style.borderColor = 'var(--color-primary)';
        
        const feedbackTime = performance.now() - feedbackStart;
        if (feedbackTime > 100) {
          console.warn(`Input feedback exceeded 100ms: ${feedbackTime.toFixed(2)}ms`);
        }
      });
      
      input.addEventListener('blur', () => {
        input.classList.remove('focused');
        input.style.borderColor = '';
      });
      
      // Add focus/blur for keyboard navigation
      input.addEventListener('focus', () => {
        input.style.outline = '2px solid var(--color-primary)';
        input.style.outlineOffset = '2px';
      });
      
      input.addEventListener('blur', () => {
        input.style.outline = '';
        input.style.outlineOffset = '';
      });
    });
  }

  /**
   * Initialize theme system with system preference detection
   */
  initTheme() {
    // Check for saved theme preference or default to system preference
    const savedTheme = localStorage.getItem('budget-tracker-theme');
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const theme = savedTheme || systemTheme;
    
    document.documentElement.setAttribute('data-theme', theme);
    this.updateThemeIcon(theme);
    
    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!savedTheme) {
        const newTheme = e.matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        this.updateThemeIcon(newTheme);
      }
    });
  }

  /**
   * Toggle theme between light and dark with smooth transition
   */
  toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    // Add transition class for smooth theme switching
    document.documentElement.style.transition = 'background-color 0.3s ease, color 0.3s ease';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('budget-tracker-theme', newTheme);
    this.updateThemeIcon(newTheme);
    
    // Remove transition after animation completes
    setTimeout(() => {
      document.documentElement.style.transition = '';
    }, 300);
  }

  /**
   * Update theme toggle icon based on current theme
   */
  updateThemeIcon(theme) {
    const icon = document.querySelector('.theme-toggle__icon');
    if (!icon) return;
    
    if (theme === 'dark') {
      // Moon icon for dark theme
      icon.innerHTML = `
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
      `;
      icon.setAttribute('aria-label', 'Switch to light theme');
    } else {
      // Sun icon for light theme
      icon.innerHTML = `
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      `;
      icon.setAttribute('aria-label', 'Switch to dark theme');
    }
  }

  /**
   * Initialize form with current date and proper validation
   */
  initForm() {
    const dateInput = document.getElementById('transactionDate');
    if (dateInput) {
      // Set to current date
      dateInput.value = new Date().toISOString().split('T')[0];
      
      // Add date validation
      dateInput.addEventListener('change', (e) => {
        const selectedDate = new Date(e.target.value);
        const today = new Date();
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(today.getFullYear() - 1);
        
        if (selectedDate > today) {
          this.showToast('Transaction date cannot be in the future', 'error');
          e.target.value = today.toISOString().split('T')[0];
        } else if (selectedDate < oneYearAgo) {
          if (!confirm('This transaction is more than a year old. Are you sure you want to add it?')) {
            e.target.value = today.toISOString().split('T')[0];
          }
        }
      });
    }
    
    // Initialize with empty category options
    this.updateCategoryOptions('');
    
    // Add amount input formatting
    const amountInput = document.getElementById('transactionAmount');
    if (amountInput) {
      amountInput.addEventListener('input', (e) => {
        // Allow only numbers and decimal point
        let value = e.target.value.replace(/[^\d.]/g, '');
        
        // Ensure only one decimal point
        const parts = value.split('.');
        if (parts.length > 2) {
          value = parts[0] + '.' + parts.slice(1).join('');
        }
        
        // Limit to 2 decimal places
        if (parts[1] && parts[1].length > 2) {
          value = parts[0] + '.' + parts[1].substring(0, 2);
        }
        
        e.target.value = value;
      });
    }
  }

  /**
   * Update category dropdown based on transaction type
   */
  updateCategoryOptions(type) {
    const categorySelect = document.getElementById('transactionCategory');
    if (!categorySelect) return;
    
    // Clear existing options except the first one
    categorySelect.innerHTML = '<option value="">Select Category</option>';
    
    if (type && this.categories[type]) {
      this.categories[type].forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        categorySelect.appendChild(option);
      });
    }
    
    // Enable/disable category select based on type selection
    categorySelect.disabled = !type;
  }

  /**
   * Populate filter categories dropdown with all available categories
   */
  populateFilterCategories() {
    const filterCategorySelect = document.getElementById('filterCategory');
    if (!filterCategorySelect) return;
    
    // Clear existing options except the first one
    while (filterCategorySelect.children.length > 1) {
      filterCategorySelect.removeChild(filterCategorySelect.lastChild);
    }
    
    // Add all categories from both income and expense
    const allCategories = [...this.categories.income, ...this.categories.expense];
    const uniqueCategories = [...new Set(allCategories)];
    
    // Sort categories alphabetically
    uniqueCategories.sort().forEach(category => {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      filterCategorySelect.appendChild(option);
    });
  }

  /**
   * Handle transaction form submission with validation and error handling
   */
  async handleTransactionSubmit(event) {
    event.preventDefault();
    
    const submitStart = performance.now();
    this.showLoading();
    
    try {
      // Collect form data
      const transaction = {
        type: document.getElementById('transactionType').value.trim(),
        amount: parseFloat(document.getElementById('transactionAmount').value),
        category: document.getElementById('transactionCategory').value.trim(),
        description: document.getElementById('transactionDescription').value.trim() || '',
        date: document.getElementById('transactionDate').value,
        timestamp: new Date().toISOString()
      };
      
      // Comprehensive validation
      this.validateTransaction(transaction);
      
      // Save to IndexedDB
      await this.saveTransaction(transaction);
      
      // Reset form and refresh data
      event.target.reset();
      this.initForm();
      
      // Reload and update UI
      await this.loadTransactions();
      this.updateSummary();
      this.renderTransactions();
      
      // Apply current filters to maintain filter state
      this.applyFilters();
      
      this.showToast('Transaction added successfully!', 'success');
      
      // Focus back to transaction type for quick entry
      const typeSelect = document.getElementById('transactionType');
      if (typeSelect) typeSelect.focus();
      
    } catch (error) {
      console.error('Failed to add transaction:', error);
      this.showToast(error.message || 'Failed to add transaction. Please try again.', 'error');
    } finally {
      this.hideLoading();
      
      // Check performance budget
      const submitTime = performance.now() - submitStart;
      if (submitTime > 1000) {
        console.warn(`Form submission exceeded 1s budget: ${submitTime.toFixed(2)}ms`);
      }
    }
  }

  /**
   * Validate transaction data
   */
  validateTransaction(transaction) {
    if (!transaction.type) {
      throw new Error('Please select a transaction type');
    }
    
    if (!transaction.amount || isNaN(transaction.amount) || transaction.amount <= 0) {
      throw new Error('Please enter a valid amount greater than 0');
    }
    
    if (transaction.amount > 10000000) {
      throw new Error('Amount cannot exceed ₹1,00,00,000');
    }
    
    if (!transaction.category) {
      throw new Error('Please select a category');
    }
    
    if (!transaction.date) {
      throw new Error('Please select a date');
    }
    
    // Validate date
    const transactionDate = new Date(transaction.date);
    const today = new Date();
    if (transactionDate > today) {
      throw new Error('Transaction date cannot be in the future');
    }
    
    // Validate description length
    if (transaction.description.length > 200) {
      throw new Error('Description cannot exceed 200 characters');
    }
  }

  /**
   * Save transaction to IndexedDB with error handling
   */
  async saveTransaction(transaction) {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }
      
      const tx = this.db.transaction(['transactions'], 'readwrite');
      const store = tx.objectStore('transactions');
      const request = store.add(transaction);
      
      tx.onerror = () => {
        console.error('Transaction failed:', tx.error);
        reject(new Error('Failed to save transaction'));
      };
      
      tx.oncomplete = () => {
        resolve(request.result);
      };
      
      request.onerror = () => {
        console.error('Add request failed:', request.error);
        reject(new Error('Failed to save transaction'));
      };
    });
  }

  /**
   * Load transactions from IndexedDB with error handling
   */
  async loadTransactions() {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }
      
      const tx = this.db.transaction(['transactions'], 'readonly');
      const store = tx.objectStore('transactions');
      const request = store.getAll();
      
      tx.onerror = () => {
        console.error('Load transactions failed:', tx.error);
        reject(new Error('Failed to load transactions'));
      };
      
      request.onsuccess = () => {
        // Sort transactions by date (newest first) then by timestamp
        this.transactions = request.result.sort((a, b) => {
          const dateCompare = new Date(b.date) - new Date(a.date);
          if (dateCompare === 0) {
            return new Date(b.timestamp) - new Date(a.timestamp);
          }
          return dateCompare;
        });
        resolve();
      };
      
      request.onerror = () => {
        console.error('Get all request failed:', request.error);
        reject(new Error('Failed to load transactions'));
      };
    });
  }

  /**
   * Delete transaction from IndexedDB
   */
  async deleteTransaction(id) {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }
      
      const tx = this.db.transaction(['transactions'], 'readwrite');
      const store = tx.objectStore('transactions');
      const request = store.delete(id);
      
      tx.onerror = () => {
        console.error('Delete transaction failed:', tx.error);
        reject(new Error('Failed to delete transaction'));
      };
      
      tx.oncomplete = () => {
        resolve();
      };
      
      request.onerror = () => {
        console.error('Delete request failed:', request.error);
        reject(new Error('Failed to delete transaction'));
      };
    });
  }

  /**
   * Update balance summary with proper formatting
   */
  updateSummary() {
    const totalIncome = this.transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
      
    const totalExpenses = this.transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
      
    const balance = totalIncome - totalExpenses;
    
    // Update UI elements
    const totalIncomeElement = document.getElementById('totalIncome');
    const totalExpensesElement = document.getElementById('totalExpenses');
    const currentBalanceElement = document.getElementById('currentBalance');
    
    if (totalIncomeElement) {
      totalIncomeElement.textContent = this.formatCurrency(totalIncome);
    }
    
    if (totalExpensesElement) {
      totalExpensesElement.textContent = this.formatCurrency(totalExpenses);
    }
    
    if (currentBalanceElement) {
      currentBalanceElement.textContent = this.formatCurrency(balance);
      
      // Update balance color and add visual indication
      currentBalanceElement.style.color = balance >= 0 ? 'var(--color-success)' : 'var(--color-danger)';
      
      // Add animation for balance changes
      currentBalanceElement.style.transform = 'scale(1.05)';
      setTimeout(() => {
        currentBalanceElement.style.transform = 'scale(1)';
      }, 200);
    }
  }

  /**
   * Apply filters to transaction display with performance optimization
   */
  applyFilters() {
    const filterStart = performance.now();
    
    const typeFilter = document.getElementById('filterType')?.value || '';
    const categoryFilter = document.getElementById('filterCategory')?.value || '';
    const periodFilter = document.getElementById('filterPeriod')?.value || '';
    
    let filteredTransactions = [...this.transactions];
    
    // Apply type filter
    if (typeFilter) {
      filteredTransactions = filteredTransactions.filter(t => t.type === typeFilter);
    }
    
    // Apply category filter
    if (categoryFilter) {
      filteredTransactions = filteredTransactions.filter(t => t.category === categoryFilter);
    }
    
    // Apply period filter
    if (periodFilter) {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      filteredTransactions = filteredTransactions.filter(t => {
        const transactionDate = new Date(t.date);
        
        switch (periodFilter) {
          case 'today':
            return transactionDate >= today;
          case 'week':
            const weekStart = new Date(today);
            weekStart.setDate(today.getDate() - today.getDay());
            return transactionDate >= weekStart;
          case 'month':
            return transactionDate.getMonth() === now.getMonth() && 
                   transactionDate.getFullYear() === now.getFullYear();
          case 'year':
            return transactionDate.getFullYear() === now.getFullYear();
          default:
            return true;
        }
      });
    }
    
    this.renderTransactions(filteredTransactions);
    
    // Check performance budget
    const filterTime = performance.now() - filterStart;
    if (filterTime > 100) {
      console.warn(`Filter application exceeded 100ms: ${filterTime.toFixed(2)}ms`);
    }
  }

  /**
   * Clear all filters and reset to show all transactions
   */
  clearFilters() {
    const filterElements = [
      'filterType',
      'filterCategory', 
      'filterPeriod'
    ];
    
    filterElements.forEach(id => {
      const element = document.getElementById(id);
      if (element) element.value = '';
    });
    
    this.renderTransactions();
  }

  /**
   * Render transactions in card grid with optimized DOM manipulation
   */
  renderTransactions(transactions = this.transactions) {
    const renderStart = performance.now();
    const grid = document.getElementById('transactionGrid');
    const emptyState = document.getElementById('emptyState');
    const countElement = document.getElementById('transactionCount');
    
    if (!grid) return;
    
    // Update transaction count
    if (countElement) {
      const count = transactions.length;
      countElement.textContent = `${count} transaction${count !== 1 ? 's' : ''}`;
    }
    
    // Show empty state if no transactions
    if (transactions.length === 0) {
      grid.style.display = 'none';
      if (emptyState) emptyState.style.display = 'block';
      return;
    }
    
    // Hide empty state and show grid
    grid.style.display = 'grid';
    if (emptyState) emptyState.style.display = 'none';
    
    // Use DocumentFragment for efficient DOM manipulation
    const fragment = document.createDocumentFragment();
    
    // Create transaction cards
    transactions.forEach(transaction => {
      const cardElement = document.createElement('div');
      cardElement.className = 'transaction-card';
      cardElement.innerHTML = this.createTransactionCardHTML(transaction);
      fragment.appendChild(cardElement);
    });
    
    // Clear grid and add all cards at once
    grid.innerHTML = '';
    grid.appendChild(fragment);
    
    // Add event listeners to delete buttons
    grid.querySelectorAll('.transaction-card__action--delete').forEach(button => {
      button.addEventListener('click', (e) => this.handleDeleteTransaction(e));
    });
    
    // Check performance budget
    const renderTime = performance.now() - renderStart;
    if (renderTime > 1000) {
      console.warn(`Transaction rendering exceeded 1s budget: ${renderTime.toFixed(2)}ms`);
    }
  }

  /**
   * Create transaction card HTML with proper accessibility
   */
  createTransactionCardHTML(transaction) {
    const formattedDate = new Date(transaction.date).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    
    const typeIcon = transaction.type === 'income' 
      ? '<line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5,12 12,5 19,12"></polyline>'
      : '<line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19,12 12,19 5,12"></polyline>';
    
    const amountPrefix = transaction.type === 'expense' ? '-' : '+';
    const amountClass = `transaction-card__amount--${transaction.type}`;
    
    return `
      <div class="transaction-card__header">
        <div class="transaction-card__type transaction-card__type--${transaction.type}">
          <svg class="icon__feathericons" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            ${typeIcon}
          </svg>
          <span class="sr-only">${transaction.type === 'income' ? 'Income' : 'Expense'}</span>
          ${transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
        </div>
        <div class="transaction-card__amount ${amountClass}" aria-label="${transaction.type === 'income' ? 'Income' : 'Expense'} amount">
          ${amountPrefix}${this.formatCurrency(transaction.amount)}
        </div>
      </div>
      <div class="transaction-card__details">
        <div class="transaction-card__category" aria-label="Category">
          ${this.escapeHtml(transaction.category)}
        </div>
        ${transaction.description ? `<div class="transaction-card__description" aria-label="Description">${this.escapeHtml(transaction.description)}</div>` : ''}
        <div class="transaction-card__date" aria-label="Date">
          ${formattedDate}
        </div>
      </div>
      <div class="transaction-card__actions">
        <button class="transaction-card__action transaction-card__action--delete" 
                data-id="${transaction.id}" 
                aria-label="Delete transaction: ${this.escapeHtml(transaction.category)} ${this.formatCurrency(transaction.amount)}"
                title="Delete this transaction">
          <svg class="icon__feathericons" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <polyline points="3,6 5,6 21,6"></polyline>
            <path d="m19,6v14a2,2 0 0,1 -2,2H7a2,2 0 0,1 -2,-2V6m3,0V4a2,2 0 0,1 2,-2h4a2,2 0 0,1 2,2v2"></path>
          </svg>
        </button>
      </div>
    `;
  }

  /**
   * Handle transaction deletion with confirmation
   */
  async handleDeleteTransaction(event) {
    const transactionId = parseInt(event.currentTarget.dataset.id);
    
    // Find transaction for confirmation message
    const transaction = this.transactions.find(t => t.id === transactionId);
    const confirmMessage = transaction 
      ? `Are you sure you want to delete this ${transaction.type}?\n\n${transaction.category}: ${this.formatCurrency(transaction.amount)}`
      : 'Are you sure you want to delete this transaction?';
    
    if (!confirm(confirmMessage)) {
      return;
    }
    
    try {
      this.showLoading();
      await this.deleteTransaction(transactionId);
      await this.loadTransactions();
      this.updateSummary();
      this.renderTransactions();
      this.applyFilters(); // Maintain current filter state
      
      this.showToast('Transaction deleted successfully!', 'success');
    } catch (error) {
      console.error('Failed to delete transaction:', error);
      this.showToast('Failed to delete transaction. Please try again.', 'error');
    } finally {
      this.hideLoading();
    }
  }

  /**
   * Format currency for display with proper locale
   */
  formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  }

  /**
   * Escape HTML to prevent XSS attacks
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Show loading indicator with timeout protection
   */
  showLoading() {
    const loading = document.getElementById('loadingIndicator');
    if (loading) {
      loading.style.display = 'flex';
      
      // Auto-hide after 10 seconds to prevent stuck loading states
      setTimeout(() => {
        this.hideLoading();
      }, 10000);
    }
  }

  /**
   * Hide loading indicator
   */
  hideLoading() {
    const loading = document.getElementById('loadingIndicator');
    if (loading) {
      loading.style.display = 'none';
    }
  }

  /**
   * Show toast notification with auto-hide and accessibility
   */
  showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const messageElement = document.querySelector('.toast__message');
    const iconElement = document.querySelector('.toast__icon');
    
    if (!toast || !messageElement || !iconElement) return;
    
    // Set message and ARIA attributes
    messageElement.textContent = message;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'assertive');
    
    // Update icon and styling based on type
    if (type === 'error') {
      toast.style.backgroundColor = 'var(--color-danger)';
      toast.setAttribute('aria-label', 'Error notification');
      iconElement.innerHTML = '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>';
    } else {
      toast.style.backgroundColor = 'var(--color-success)';
      toast.setAttribute('aria-label', 'Success notification');
      iconElement.innerHTML = '<polyline points="20,6 9,17 4,12"></polyline>';
    }
    
    // Show toast with animation
    toast.style.display = 'block';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    
    // Animate in
    requestAnimationFrame(() => {
      toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      toast.style.opacity = '1';
      toast.style.transform = 'translateX(0)';
    });
    
    // Auto-hide after 4 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      
      setTimeout(() => {
        toast.style.display = 'none';
        toast.style.transition = '';
      }, 300);
    }, 4000);
  }

  /**
   * Export transactions as JSON (future feature)
   */
  async exportData() {
    try {
      const data = {
        transactions: this.transactions,
        exportDate: new Date().toISOString(),
        version: '1.0'
      };
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `budget-tracker-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      this.showToast('Data exported successfully!', 'success');
    } catch (error) {
      console.error('Export failed:', error);
      this.showToast('Failed to export data', 'error');
    }
  }

  /**
   * Get transaction statistics (future feature)
   */
  getStatistics() {
    const stats = {
      totalTransactions: this.transactions.length,
      totalIncome: this.transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
      totalExpenses: this.transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
      averageIncome: 0,
      averageExpense: 0,
      topIncomeCategory: null,
      topExpenseCategory: null
    };
    
    const incomeTransactions = this.transactions.filter(t => t.type === 'income');
    const expenseTransactions = this.transactions.filter(t => t.type === 'expense');
    
    if (incomeTransactions.length > 0) {
      stats.averageIncome = stats.totalIncome / incomeTransactions.length;
    }
    
    if (expenseTransactions.length > 0) {
      stats.averageExpense = stats.totalExpenses / expenseTransactions.length;
    }
    
    // Find top categories
    const incomeCategorySums = {};
    const expenseCategorySums = {};
    
    incomeTransactions.forEach(t => {
      incomeCategorySums[t.category] = (incomeCategorySums[t.category] || 0) + t.amount;
    });
    
    expenseTransactions.forEach(t => {
      expenseCategorySums[t.category] = (expenseCategorySums[t.category] || 0) + t.amount;
    });
    
    if (Object.keys(incomeCategorySums).length > 0) {
      stats.topIncomeCategory = Object.entries(incomeCategorySums)
        .sort(([,a], [,b]) => b - a)[0][0];
    }
    
    if (Object.keys(expenseCategorySums).length > 0) {
      stats.topExpenseCategory = Object.entries(expenseCategorySums)
        .sort(([,a], [,b]) => b - a)[0][0];
    }
    
    return stats;
  }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new BudgetTracker();
});

// Service Worker registration with proper error handling
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // Check if service worker file exists before registering
      const response = await fetch('/service-worker.js', { method: 'HEAD' });
      if (response.ok) {
        const registration = await navigator.serviceWorker.register('/service-worker.js');
        console.log('Service Worker registered successfully:', registration.scope);
        
        // Handle service worker updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // New content is available, prompt user to refresh
              if (confirm('New version available! Click OK to refresh the page.')) {
                window.location.reload();
              }
            }
          });
        });
      } else {
        console.log('Service Worker file not found, skipping registration');
      }
    } catch (error) {
      console.log('Service Worker registration failed:', error);
    }
  });
}

// Handle offline/online status
window.addEventListener('online', () => {
  console.log('App is online');
  // Could implement data sync here if backend was available
});

window.addEventListener('offline', () => {
  console.log('App is offline - using local data');
  // Show offline indicator if desired
});

// Handle page visibility changes for performance
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Page is hidden, pause any non-essential operations
    console.log('App moved to background');
  } else {
    // Page is visible, resume normal operations
    console.log('App is active');
  }
});

// Performance monitoring
if ('performance' in window && 'getEntriesByType' in performance) {
  window.addEventListener('load', () => {
    setTimeout(() => {
      const navigation = performance.getEntriesByType('navigation')[0];
      if (navigation) {
        console.log(`Page load time: ${navigation.loadEventEnd - navigation.fetchStart}ms`);
      }
    }, 0);
  });
}
