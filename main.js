let icons = {
  Fajr: "🌙",
  Sunrise: "🌅",
  Dhuhr: "☀️",
  Asr: "🌤️",
  Maghrib: "🌇",
  Isha: "🌃",
};

let prayerNames = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];

function to12h(timeStr) {
  let [h, m] = timeStr.split(":").map((el) => Number(el));
  let ampm = h >= 12 ? "PM" : "AM";
  let h12;
  if (h % 12 === 0) {
    h12 = 12;
  } else {
    h12 = h % 12;
  }

  let minutes;
  if (m < 10) {
    minutes = "0" + m;
  } else {
    minutes = m;
  }
  let timeString = h12 + ":" + minutes;
  let totalMinutes = h * 60 + m;

  return {
    time: timeString,  // 3:30
    ampm: ampm,  // PM
  };
}

function getNextPrayer(timings) {
  let now = new Date();
  let currentMinutes = now.getHours() * 60 + now.getMinutes();
  for (let name of prayerNames) {
    if (!timings[name]) continue;
    let [h, m] = timings[name].split(":").map(el => Number(el));
    let total = h * 60 + m;
    if (total > currentMinutes) return name;
  }
  return "Fajr";
}

function showLoader(show) {
  let loader = document.getElementById("loader");

  if (show) {
    loader.classList.add("active");
  } else {
    loader.classList.remove("active");
  }
}

function fetchAllCountryAndCities() {
  let countries = document.querySelector(".countries");
  let cities = document.querySelector(".cities");
  let input_date = document.querySelector(".date");

  return axios
    .get("https://countriesnow.space/api/v0.1/countries")
    .then((response) => {
      let list = response.data.data;
      for (let info of list) {
        countries.innerHTML += `<option value="${info.country}" ${info.country === "Egypt" ? "selected" : ""}>${info.country}</option>`;
      }

      let defaultCountryCities = list.find((c) => c.country === "Egypt");
      if (defaultCountryCities) {
        cities.innerHTML = "";
        defaultCountryCities.cities.forEach((city) => {
          cities.innerHTML += `<option ${city === "Cairo" ? "selected" : ""} value="${city}">${city}</option>`;
        });
      }

      countries.addEventListener("change", () => {
        let country = countries.value;
        let countryObj = list.find((c) => c.country === country);
        cities.innerHTML = "";
        if (countryObj) {
          for (let city of countryObj.cities) {
            cities.innerHTML += `<option value="${city}">${city}</option>`;
          }
        }
        fetchPrayerTime(cities.value, country, input_date.value);
      });

      cities.addEventListener("change", () => {
        fetchPrayerTime(cities.value, countries.value, input_date.value);
      });

      input_date.addEventListener("change", () => {
        fetchPrayerTime(cities.value, countries.value, input_date.value);
      });
    });
}

function fetchPrayerTime(city, country, selectedDate) {
  let input_date = document.querySelector(".date");
  let prayer_times = document.getElementById("prayerTimes");

  let today = new Date();
  let year = today.getFullYear();
  let month = String(today.getMonth() + 1).padStart(2, "0");
  let day = String(today.getDate()).padStart(2, "0");
  let defaultDate = `${year}-${month}-${day}`;

  input_date.value = selectedDate || defaultDate;

  let [yyyy, mm, dd] = input_date.value.split("-");
  let date = `${dd}-${mm}-${yyyy}`;

  showLoader(true);
  prayer_times.innerHTML = "";

  let url = `https://api.aladhan.com/v1/timingsByCity/${date}?city=${city}&country=${country}`;

  axios
    .get(url)
    .then((response) => {
      showLoader(false);
      let data = response.data.data;
      let timings = data.timings;
      let date_milady = data.date.gregorian.date;
      let date_higry = data.date.hijri.date;
      let arabic_day = data.date.hijri.weekday.ar;

      let nextPrayer = getNextPrayer(timings);

      let cardsHTML = prayerNames
        .map((name, i) => {
          let { time, ampm } = to12h(timings[name]);
          let isActive = name === nextPrayer;
          return `
        <div class="prayer-card ${isActive ? "active" : ""}" style="animation-delay:${i * 0.07}s">
          <span class="prayer-icon">${icons[name]}</span>
          <div class="prayer-name">${name}</div>
          <div class="prayer-time">${time}</div>
          <div class="prayer-ampm">${ampm}</div>
        </div>
      `;
        })
        .join("");

      prayer_times.innerHTML = `
      <div class="info-bar">
        <div>
          <div class="location">${city}, ${country}</div>
          <div class="dates">
            <span>${date_milady}</span>
            <span>${date_higry}</span>
          </div>
        </div>
        <div class="arabic-day">${arabic_day}</div>
      </div>
      <div class="prayer-grid">${cardsHTML}</div>
    `;
    })
    .catch(() => {
      showLoader(false);
      prayer_times.innerHTML = `<p style="text-align:center;color:#7d8590;padding:2rem">Could not load prayer times. Please try again.</p>`;
    });
}

fetchAllCountryAndCities().then(() => {
  fetchPrayerTime("Cairo", "Egypt");
});
