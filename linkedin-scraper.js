const puppeteer = require('puppeteer');
const express = require('express');
const { createProxyAgent } = require('proxy-agent');

class LinkedInScraperPro {
  constructor() {
    this.browser = null;
    this.page = null;
    this.browserPool = [];
    this.maxPoolSize = 3;
    this.currentProxyIndex = 0;
    
    // Production proxy configuration
    this.proxyConfig = {
      // Replace with your actual proxy service credentials
      residential: [
        'http://username:password@proxy1.smartproxy.com:10000',
        'http://username:password@proxy2.smartproxy.com:10001',
        'http://username:password@proxy3.smartproxy.com:10002',
        'http://username:password@proxy4.smartproxy.com:10003',
        'http://username:password@proxy5.smartproxy.com:10004'
      ],
      // Backup datacenter proxies
      datacenter: [
        'http://username:password@dc1.proxy-service.com:8080',
        'http://username:password@dc2.proxy-service.com:8080'
      ]
    };
    
    // Rate limiting configuration
    this.rateLimiter = {
      requestsPerMinute: 10,
      requestHistory: [],
      delayBetweenRequests: 6000, // 6 seconds minimum
      randomDelayRange: 3000 // +0-3 seconds random
    };
    
    // User agent rotation
    this.userAgents = [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0'
    ];
    
    // Viewport variations
    this.viewports = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 1536, height: 864 },
      { width: 1280, height: 720 }
    ];
  }

  // Enhanced proxy rotation with health checking
  async getHealthyProxy() {
    const allProxies = [...this.proxyConfig.residential, ...this.proxyConfig.datacenter];
    
    // Simple round-robin for now (can be enhanced with health checks)
    const proxy = allProxies[this.currentProxyIndex % allProxies.length];
    this.currentProxyIndex++;
    
    return proxy;
  }

  // Rate limiting enforcement
  async enforceRateLimit() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    // Clean old requests
    this.rateLimiter.requestHistory = this.rateLimiter.requestHistory.filter(
      time => time > oneMinuteAgo
    );
    
    // Check if we're at the limit
    if (this.rateLimiter.requestHistory.length >= this.rateLimiter.requestsPerMinute) {
      const waitTime = this.rateLimiter.requestHistory[0] + 60000 - now;
      console.log(`Rate limit reached. Waiting ${waitTime}ms...`);
      await this.delay(waitTime);
    }
    
    // Add random human-like delay
    const randomDelay = this.rateLimiter.delayBetweenRequests + 
                       Math.random() * this.rateLimiter.randomDelayRange;
    await this.delay(randomDelay);
    
    // Record this request
    this.rateLimiter.requestHistory.push(now);
  }

  // Human-like delay function
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get random user agent and viewport
  getRandomBrowserProfile() {
    const userAgent = this.userAgents[Math.floor(Math.random() * this.userAgents.length)];
    const viewport = this.viewports[Math.floor(Math.random() * this.viewports.length)];
    return { userAgent, viewport };
  }

  // Enhanced browser initialization with stealth mode
  async initBrowser(useProxy = true) {
    const proxy = useProxy ? await this.getHealthyProxy() : null;
    const { userAgent, viewport } = this.getRandomBrowserProfile();
    
    console.log(`Initializing browser with proxy: ${proxy ? 'YES' : 'NO'}`);
    
    const browserArgs = [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu',
      '--disable-web-security',
      '--disable-features=VizDisplayCompositor',
      '--disable-background-networking',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--disable-client-side-phishing-detection',
      '--disable-crash-reporter',
      '--disable-oopr-debug-crash-dump',
      '--no-crash-upload',
      '--disable-low-res-tiling',
      '--log-level=3',
      '--silent',
      `--window-size=${viewport.width},${viewport.height}`,
      // Anti-detection flags
      '--disable-blink-features=AutomationControlled',
      '--exclude-switches=enable-automation',
      '--disable-extensions-http-throttling'
    ];

    if (proxy) {
      browserArgs.push(`--proxy-server=${proxy}`);
    }

    this.browser = await puppeteer.launch({
      args: browserArgs,
      headless: 'new',
      ignoreDefaultArgs: ['--enable-automation'],
      ignoreHTTPSErrors: true
    });

    this.page = await this.browser.newPage();
    
    // Enhanced stealth configuration
    await this.page.setUserAgent(userAgent);
    await this.page.setViewport(viewport);
    
    // Remove automation indicators
    await this.page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined,
      });
      
      // Remove automation flags
      delete navigator.__proto__.webdriver;
      
      // Mock plugins
      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5],
      });
      
      // Mock languages
      Object.defineProperty(navigator, 'languages', {
        get: () => ['en-US', 'en'],
      });
      
      // Mock permissions
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications' ?
          Promise.resolve({ state: Notification.permission }) :
          originalQuery(parameters)
      );
    });
    
    // Enhanced request interception with intelligent resource blocking
    await this.page.setRequestInterception(true);
    this.page.on('request', (req) => {
      const resourceType = req.resourceType();
      const url = req.url();
      
      // Block unnecessary resources but allow critical ones
      if (resourceType === 'image' && !url.includes('profile') && !url.includes('avatar')) {
        req.abort();
      } else if (resourceType === 'media' || resourceType === 'font') {
        req.abort();
      } else if (resourceType === 'stylesheet' && !url.includes('linkedin.com')) {
        req.abort();
      } else {
        // Add random headers to requests
        const headers = {
          ...req.headers(),
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'DNT': '1',
          'Upgrade-Insecure-Requests': '1'
        };
        req.continue({ headers });
      }
    });
    
    // Set additional headers
    await this.page.setExtraHTTPHeaders({
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br'
    });
  }

  // Enhanced LinkedIn scraping with retry logic
  async scrapeLinkedInData(linkedinUrl, lastXDays = 30, retries = 3) {
    let lastError = null;
    
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`Attempt ${attempt}/${retries} for: ${linkedinUrl}`);
        
        // Enforce rate limiting
        await this.enforceRateLimit();
        
        // Initialize browser for each attempt (fresh session)
        if (this.browser) {
          await this.browser.close();
        }
        await this.initBrowser(true);
        
        // Random delay before navigation
        await this.delay(1000 + Math.random() * 2000);
        
        console.log(`Starting scrape for: ${linkedinUrl}`);
        
        // Navigate with enhanced options
        await this.page.goto(linkedinUrl, { 
          waitUntil: ['networkidle0', 'domcontentloaded'],
          timeout: 45000 
        });
        
        // Wait for page to stabilize
        await this.delay(2000 + Math.random() * 2000);
        
        // Check for various blocking scenarios
        const blockingIndicators = await this.page.evaluate(() => {
          const indicators = {
            authwall: !!document.querySelector('.authwall'),
            loginRequired: !!document.querySelector('[data-tracking-control-name="public_profile_contextual_sign_in"]'),
            challengePage: window.location.href.includes('challenge'),
            errorPage: !!document.querySelector('.error-page'),
            profileExists: !!document.querySelector('h1')
          };
          return indicators;
        });
        
        if (blockingIndicators.authwall || blockingIndicators.loginRequired || 
            blockingIndicators.challengePage || blockingIndicators.errorPage) {
          throw new Error(`LinkedIn access blocked: ${JSON.stringify(blockingIndicators)}`);
        }
        
        if (!blockingIndicators.profileExists) {
          throw new Error('Profile page did not load properly');
        }
        
        // Enhanced data extraction with multiple selectors
        const profileData = await this.page.evaluate(() => {
          const getTextContent = (selectors) => {
            if (typeof selectors === 'string') selectors = [selectors];
            for (const selector of selectors) {
              const element = document.querySelector(selector);
              if (element) return element.textContent.trim();
            }
            return '';
          };
          
          const profile = {
            name: getTextContent([
              'h1.text-heading-xlarge',
              'h1[data-generated-suggestion-target]',
              '.pv-text-details__left-panel h1',
              'h1'
            ]),
            headline: getTextContent([
              '.text-body-medium.break-words',
              '.pv-text-details__left-panel .text-body-medium',
              '.top-card-layout__headline'
            ]),
            location: getTextContent([
              '.text-body-small.inline.t-black--light.break-words',
              '.pv-text-details__left-panel .text-body-small',
              '.top-card__subline-item'
            ]),
            about: '',
            experience: [],
            education: [],
            user_original_posts: [],
            user_replies: []
          };
          
          // Enhanced about section extraction
          const aboutSelectors = [
            '#about ~ * .pv-shared-text-with-see-more span[aria-hidden="true"]',
            '.pv-about-section .pv-shared-text-with-see-more span',
            '[data-section="summary"] .pv-shared-text-with-see-more span'
          ];
          profile.about = getTextContent(aboutSelectors);
          
          // Enhanced experience extraction
          const experienceSection = document.querySelector('#experience') || 
                                  document.querySelector('[data-section="experience"]');
          if (experienceSection) {
            const experiences = experienceSection.parentElement.querySelectorAll('.pvs-entity, .pv-entity__summary-info');
            experiences.forEach(exp => {
              const titleSelectors = [
                '.t-bold span[aria-hidden="true"]',
                '.pv-entity__summary-info-v2 h3',
                '.mr1.t-bold span'
              ];
              const companySelectors = [
                '.t-14.t-normal span[aria-hidden="true"]',
                '.pv-entity__secondary-title',
                '.t-14.t-normal.t-black--light span'
              ];
              
              const title = getTextContent(titleSelectors);
              const company = getTextContent(companySelectors);
              
              if (title && company) {
                profile.experience.push({
                  title: title,
                  company: company,
                  duration: getTextContent(['.t-14.t-normal.t-black--light span[aria-hidden="true"]'])
                });
              }
            });
          }
          
          return profile;
        });
        
        // Enhanced activity scraping with error handling
        try {
          const activityLinks = await this.page.$$('a[href*="/detail/recent-activity/"]');
          if (activityLinks.length > 0) {
            await activityLinks[0].click();
            await this.page.waitForTimeout(3000);
            
            const posts = await this.page.evaluate((days) => {
              const posts = [];
              const postSelectors = [
                '.feed-shared-update-v2',
                '.profile-creator-shared-update',
                '[data-urn*="activity"]'
              ];
              
              let postElements = [];
              for (const selector of postSelectors) {
                postElements = document.querySelectorAll(selector);
                if (postElements.length > 0) break;
              }
              
              postElements.forEach(post => {
                const textElement = post.querySelector('.break-words span[dir="ltr"], .feed-shared-text span');
                const timeElement = post.querySelector('time, .feed-shared-actor__sub-description time');
                
                if (textElement && timeElement) {
                  const postText = textElement.textContent.trim();
                  const timeStr = timeElement.getAttribute('datetime') || timeElement.textContent;
                  
                  try {
                    const postDate = new Date(timeStr);
                    const cutoffDate = new Date();
                    cutoffDate.setDate(cutoffDate.getDate() - days);
                    
                    if (postDate > cutoffDate && postText.length > 10) {
                      posts.push({
                        text: postText,
                        posted: postDate.toISOString(),
                        engagement: {
                          likes: 0,
                          comments: 0,
                          reposts: 0
                        }
                      });
                    }
                  } catch (dateError) {
                    // Skip posts with invalid dates
                  }
                }
              });
              
              return posts;
            }, lastXDays);
            
            profileData.user_original_posts = posts;
          }
        } catch (activityError) {
          console.log('Could not scrape activity feed:', activityError.message);
        }
        
        console.log(`Successfully scraped profile: ${profileData.name} (attempt ${attempt})`);
        return {
          success: true,
          data: profileData,
          metadata: {
            attempt: attempt,
            timestamp: new Date().toISOString(),
            proxy_used: true
          }
        };
        
      } catch (error) {
        console.error(`Attempt ${attempt} failed:`, error.message);
        lastError = error;
        
        // Take screenshot for debugging on final attempt
        if (attempt === retries && this.page) {
          try {
            await this.page.screenshot({ 
              path: `error-screenshot-${Date.now()}.png`,
              fullPage: false 
            });
          } catch (screenshotError) {
            console.log('Could not take screenshot:', screenshotError.message);
          }
        }
        
        // Clean up browser before retry
        if (this.browser) {
          await this.browser.close();
          this.browser = null;
        }
        
        // Wait before retry with exponential backoff
        if (attempt < retries) {
          const waitTime = Math.pow(2, attempt) * 1000 + Math.random() * 2000;
          console.log(`Waiting ${waitTime}ms before retry...`);
          await this.delay(waitTime);
        }
      }
    }
    
    // All attempts failed
    return {
      success: false,
      error: {
        message: lastError.message,
        type: lastError.name,
        url: linkedinUrl,
        attempts: retries
      }
    };
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }
}

// Express API server with enhanced error handling
const app = express();
app.use(express.json({ limit: '10mb' }));

// CORS configuration
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Scraper pool management
const scraperPool = [];
const maxScrapers = 3;

function getAvailableScraper() {
  // Simple round-robin, can be enhanced with health checking
  if (scraperPool.length < maxScrapers) {
    const scraper = new LinkedInScraperPro();
    scraperPool.push(scraper);
    return scraper;
  }
  return scraperPool[Math.floor(Math.random() * scraperPool.length)];
}

// Enhanced health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    version: '2.0.0-production',
    features: {
      proxy_rotation: true,
      rate_limiting: true,
      stealth_mode: true,
      retry_logic: true,
      connection_pooling: true
    },
    pool_status: {
      active_scrapers: scraperPool.length,
      max_scrapers: maxScrapers
    }
  });
});

// Enhanced scraping endpoint
app.post('/scrape-linkedin', async (req, res) => {
  const startTime = Date.now();
  let scraper = null;
  
  try {
    const { linkedin_url, last_x_days = 30, retries = 3 } = req.body;
    
    if (!linkedin_url) {
      return res.status(400).json({ 
        success: false,
        error: { 
          message: 'linkedin_url is required',
          code: 'MISSING_URL'
        } 
      });
    }

    // Enhanced URL validation
    const linkedinRegex = /^https?:\/\/(www\.)?linkedin\.com\/in\/[a-zA-Z0-9-_%\u00C0-\u017F]+\/?(\?.*)?$/;
    if (!linkedinRegex.test(linkedin_url)) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Invalid LinkedIn profile URL format',
          code: 'INVALID_URL'
        }
      });
    }

    console.log(`[${new Date().toISOString()}] Scraping request: ${linkedin_url}`);
    
    scraper = getAvailableScraper();
    const result = await scraper.scrapeLinkedInData(linkedin_url, last_x_days, retries);
    
    // Add performance metrics
    result.metadata = {
      ...result.metadata,
      processing_time_ms: Date.now() - startTime,
      server_timestamp: new Date().toISOString()
    };
    
    if (result.success) {
      res.json(result);
      console.log(`[${new Date().toISOString()}] SUCCESS: ${linkedin_url} (${Date.now() - startTime}ms)`);
    } else {
      res.status(422).json(result);
      console.log(`[${new Date().toISOString()}] FAILED: ${linkedin_url} - ${result.error.message}`);
    }

  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({
      success: false,
      error: {
        message: 'Internal server error',
        details: error.message,
        processing_time_ms: Date.now() - startTime
      }
    });
  }
});

// Status endpoint for monitoring
app.get('/status', (req, res) => {
  res.json({
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    active_scrapers: scraperPool.length,
    timestamp: new Date().toISOString()
  });
});

// Graceful shutdown with cleanup
const gracefulShutdown = async () => {
  console.log('Shutting down gracefully...');
  
  // Close all scrapers
  for (const scraper of scraperPool) {
    await scraper.close();
  }
  
  process.exit(0);
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`LinkedIn scraper service (Production) running on port ${PORT}`);
  console.log('Phase 2: Production Hardening Active');
  console.log('Features: Proxy rotation, Rate limiting, Stealth mode, Retry logic');
});

module.exports = LinkedInScraperPro;
