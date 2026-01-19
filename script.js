const API_URL = 'https://restcountries.com/v3.1/name/';
const COOKIE_NAME = 'likedCountries';
const COOKIE_DAYS = 7;

let likedCountries = [];
let currentCountry = null;

function setCookie(name, value, days) {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    const expires = `expires=${date.toUTCString()}`;
    document.cookie = `${name}=${value};${expires};path=/`;
}

function getCookie(name) {
    const nameEQ = `${name}=`;
    const cookies = document.cookie.split(';');
    for (let i = 0; i < cookies.length; i++) {
        let cookie = cookies[i].trim();
        if (cookie.indexOf(nameEQ) === 0) {
            return cookie.substring(nameEQ.length);
        }
    }
    return null;
}

function saveLikedCountries() {
    const jsonString = JSON.stringify(likedCountries);
    setCookie(COOKIE_NAME, jsonString, COOKIE_DAYS);
}

function loadLikedCountries() {
    const cookieValue = getCookie(COOKIE_NAME);
    if (cookieValue) {
        try {
            likedCountries = JSON.parse(cookieValue);
            renderLikedList();
        } catch (e) {
            likedCountries = [];
        }
    }
}

function showMessage(text, type) {
    const messageBox = document.getElementById('messageBox');
    messageBox.textContent = text;
    messageBox.className = `message ${type}`;
}

function hideMessage() {
    const messageBox = document.getElementById('messageBox');
    messageBox.className = 'message';
}

function formatNumber(num) {
    return num.toLocaleString('en-US');
}

function getCurrencyInfo(currencies) {
    if (!currencies) return 'N/A';
    const currencyKeys = Object.keys(currencies);
    if (currencyKeys.length === 0) return 'N/A';
    const currency = currencies[currencyKeys[0]];
    return `${currency.name} (${currency.symbol || '?'})`;
}

function getLanguages(languages) {
    if (!languages) return 'N/A';
    return Object.values(languages).join(', ');
}

function getTimezone(timezones) {
    if (!timezones || timezones.length === 0) return 'N/A';
    return timezones[0];
}

function isCountryLiked(countryName) {
    return likedCountries.some(c => c.name === countryName);
}

function renderCountryDetails(country) {
    currentCountry = country;
    const detailsDiv = document.getElementById('countryDetails');
    const isLiked = isCountryLiked(country.name.common);

    detailsDiv.innerHTML = `
        <div class="country-header">
            <img src="${country.flags.png}" alt="Flag of ${country.name.common}" class="flag-img">
            <div class="country-name">
                <h2>${country.name.common}</h2>
                <p>${country.name.official}</p>
            </div>
            <button class="like-btn ${isLiked ? 'liked' : ''}" id="likeBtn">
                ${isLiked ? '✓' : '♡'}
            </button>
        </div>

        <div class="info-grid">
            <div class="info-item">
                <div class="info-label">Capital</div>
                <div class="info-value">${country.capital ? country.capital[0] : 'N/A'}</div>
            </div>
            
            <div class="info-item">
                <div class="info-label">Population</div>
                <div class="info-value">${formatNumber(country.population)}</div>
            </div>
            
            <div class="info-item">
                <div class="info-label">Region</div>
                <div class="info-value">${country.region}${country.subregion ? ` / ${country.subregion}` : ''}</div>
            </div>
            
            <div class="info-item">
                <div class="info-label">Currency</div>
                <div class="info-value">${getCurrencyInfo(country.currencies)}</div>
            </div>
            
            <div class="info-item">
                <div class="info-label">Languages</div>
                <div class="info-value">${getLanguages(country.languages)}</div>
            </div>
            
            <div class="info-item">
                <div class="info-label">Timezone</div>
                <div class="info-value">${getTimezone(country.timezones)}</div>
            </div>
        </div>

        <a href="${country.maps.googleMaps}" target="_blank" class="map-link">
            📍 View on Google Maps
        </a>
    `;

    detailsDiv.classList.add('visible');

    document.getElementById('likeBtn').addEventListener('click', handleLikeClick);
}

function handleLikeClick() {
    if (!currentCountry) return;
    
    const countryName = currentCountry.name.common;
    const isLiked = isCountryLiked(countryName);
    
    if (isLiked) {
        likedCountries = likedCountries.filter(c => c.name !== countryName);
        showMessage(`Removed ${countryName} from liked countries`, 'success');
    } else {
        likedCountries.push({
            name: countryName,
            flag: currentCountry.flags.png
        });
        showMessage(`Added ${countryName} to liked countries`, 'success');
    }
    
    saveLikedCountries();
    renderLikedList();
    renderCountryDetails(currentCountry);
}

function renderLikedList() {
    const likedList = document.getElementById('likedList');
    
    if (likedCountries.length === 0) {
        likedList.innerHTML = '<li class="empty-state">No liked countries yet. Start exploring!</li>';
        return;
    }
    
    likedList.innerHTML = likedCountries.map((country, index) => `
        <li class="liked-item">
            <img src="${country.flag}" alt="${country.name}" class="liked-flag">
            <span class="liked-name">${country.name}</span>
            <button class="remove-btn" data-index="${index}">✕</button>
        </li>
    `).join('');
    
    const removeButtons = likedList.querySelectorAll('.remove-btn');
    removeButtons.forEach(btn => {
        btn.addEventListener('click', handleRemoveClick);
    });
}

function handleRemoveClick(e) {
    const index = parseInt(e.target.dataset.index);
    const country = likedCountries[index];
    likedCountries.splice(index, 1);
    saveLikedCountries();
    renderLikedList();
    
    if (currentCountry && currentCountry.name.common === country.name) {
        renderCountryDetails(currentCountry);
    }
    
    showMessage(`Removed ${country.name} from liked countries`, 'success');
}

async function fetchCountryData(countryName) {
    const searchBtn = document.getElementById('searchBtn');
    const detailsDiv = document.getElementById('countryDetails');
    
    searchBtn.disabled = true;
    searchBtn.textContent = 'Searching...';
    hideMessage();
    detailsDiv.innerHTML = '<div class="loading">Loading country information...</div>';
    detailsDiv.classList.add('visible');
    
    try {
        const response = await fetch(`${API_URL}${encodeURIComponent(countryName)}?fullText=true`);
        
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error(`Country "${countryName}" not found. Please check the spelling and try again.`);
            } else {
                throw new Error(`Failed to fetch country data. Server responded with status ${response.status}.`);
            }
        }
        
        const data = await response.json();
        
        if (!data || data.length === 0) {
            throw new Error(`No data found for "${countryName}".`);
        }
        
        renderCountryDetails(data[0]);
        showMessage(`Successfully loaded information for ${data[0].name.common}`, 'success');
    
    } catch (error) {
        detailsDiv.classList.remove('visible');
        
        if (error.message.includes('fetch')) {
            showMessage('Network error. Please check your internet connection and try again.', 'error');
        } else {
            showMessage(error.message, 'error');
        }
    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = 'Search';
    }
}

function handleSearch() {
    const input = document.getElementById('countryInput');
    const countryName = input.value.trim();
    
    if (!countryName) {
        showMessage('Please enter a country name', 'error');
        return;
    }
    
    fetchCountryData(countryName);
}

document.getElementById('searchBtn').addEventListener('click', handleSearch);
    
document.getElementById('countryInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

loadLikedCountries();