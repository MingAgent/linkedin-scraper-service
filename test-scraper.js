const LinkedInScraper = require('./linkedin-scraper');

async function testScraper() {
  const scraper = new LinkedInScraper();
  
  try {
    console.log('Testing LinkedIn scraper...');
    
    // Test with a public LinkedIn profile (Bill Gates)
    const result = await scraper.scrapeLinkedInData(
      'https://www.linkedin.com/in/williamhgates',
      30
    );
    
    console.log('Test Result:');
    console.log(JSON.stringify(result, null, 2));
    
  } catch (error) {
    console.error('Test Error:', error);
  } finally {
    await scraper.close();
  }
}

testScraper();
