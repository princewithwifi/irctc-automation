const IRCTC = {
  BASE_URL: 'https://www.irctc.co.in',
  SEARCH_URL: 'https://www.irctc.co.in/nget/train-search',
  LOGIN_URL: 'https://www.irctc.co.in/nget/',

  CLASSES: ['SL', '2A', '3A', '3E', '1A', 'CC', 'EC', '2S'],
  QUOTAS: ['GENERAL', 'TATKAL', 'PREMIUM TATKAL', 'LADIES', 'SENIOR CITIZEN', 'DEFENCE', 'FREIGHT'],
  BERTHS: ['Lower', 'Middle', 'Upper', 'Side Lower', 'Side Upper', 'Window Side', 'No Preference'],
  GENDERS: ['Male', 'Female', 'Transgender'],
  FOOD: ['No Food', 'Veg', 'Non Veg'],
  NATIONALITIES: ['Indian', 'Foreigner'],
  ID_TYPES: ['No ID', 'PAN', 'Aadhaar', 'Voter ID', 'Passport', 'Driving License'],

  TATKAL_AC_TIME: '10:00:00',
  TATKAL_NONAC_TIME: '11:00:00',

  DEFAULTS: {
    class: '3A',
    quota: 'GENERAL',
    berthPreference: 'No Preference',
    foodPreference: 'No Food',
    nationality: 'Indian',
    paymentMethod: 'E_WALLET',
    keepAlive: true
  }
};

const SELECTORS = {
  LOGIN_BTN: '#loginModalDisplayId .list_text a, #loginModalDisplayId .loginText, button:has-text("LOGIN")',
  USERNAME: '#userId',
  PASSWORD: '#pwd',
  CAPTCHA_INPUT: '#nlpAnswer',
  CAPTCHA_IMAGE: '#nlpCaptchaImg, #captchaImg',
  SIGNIN_BTN: '#loginbutton, .loginBtn, button[type="submit"]',

  FROM: '#fromStation, #origin',
  TO: '#toStation, #destination',
  DATE: '#jDate, #journeyDate',
  CLASS: '#journeyClass, #classType',
  QUOTA: '#quota, #journeyQuota',
  SEARCH_BTN: '#search_btn, #searchTrains, .search_btn',

  TRAIN_ROWS: '.train-list, .trainsenq, #trainList, .trainListEntityDivision',
  BOOK_NOW: '.bookBtn, #book_ticket, .pre-booking',

  PASSENGER_NAME: 'input[name*="passengerName"], #passengerName0',
  PASSENGER_AGE: 'input[name*="passengerAge"], #passengerAge0',
  PASSENGER_GENDER: 'select[name*="passengerGender"], #passengerGender0',
  PASSENGER_BERTH: 'select[name*="berthChoice"], #berthChoice0',
  PASSENGER_FOOD: 'select[name*="foodChoice"], #foodChoice0',
  PASSENGER_NATION: 'select[name*="nationality"], #nationality0',
  CONTINUE_BTN: '#continue, .continueBtn, .CONTINUE'
};

const WAIT_TIMEOUT = 25000;
