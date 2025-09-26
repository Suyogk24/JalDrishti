const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Load districts for each state
const districtsByState = JSON.parse(fs.readFileSync(path.join(__dirname, 'districtsByState.json'), 'utf-8'));

const url = "https://indiawris.gov.in/Dataset/RainFall";

// Function to fetch rainfall data for a specific state and district
async function fetchRainfallForDistrict(stateName, districtName) {
    const params = {
        stateName: stateName,
        districtName: districtName,
        agencyName: "CWC",
        startdate: "2024-12-01",
        enddate: "2024-12-05",
        download: "false",
        page: "0",
        size: "500"
    };

    try {
        console.log(`Fetching data for ${stateName} - ${districtName}...`);
        const response = await axios.post(url, {}, {
            params,
            headers: { "accept": "application/json" },
            timeout: 30000
        });
        if (response.data && response.data.data && response.data.data.length > 0) {
            console.log(`✅ Found ${response.data.data.length} records for ${stateName} - ${districtName}`);
            return {
                state: stateName,
                district: districtName,
                statusCode: response.data.statusCode,
                message: response.data.message,
                recordCount: response.data.data.length,
                data: response.data.data
            };
        } else {
            console.log(`⚠️  No data found for ${stateName} - ${districtName}`);
            return {
                state: stateName,
                district: districtName,
                statusCode: response.data?.statusCode || 200,
                message: response.data?.message || "No data available",
                recordCount: 0,
                data: []
            };
        }
    } catch (error) {
        console.error(`❌ Error fetching data for ${stateName} - ${districtName}:`, error.message);
        return {
            state: stateName,
            district: districtName,
            statusCode: 500,
            message: `Error: ${error.message}`,
            recordCount: 0,
            data: [],
            error: true
        };
    }
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Main function to fetch data for all states and districts
async function fetchRainfallAllStates() {
    console.log("🌧️  Starting to fetch rainfall data for all Indian states and districts...\n");
    const allStateData = [];
    let totalRecords = 0;
    let successfulDistricts = 0;
    let failedDistricts = 0;
    let stateIndex = 0;
    for (const stateName of Object.keys(districtsByState)) {
        stateIndex++;
        const districts = districtsByState[stateName];
        const stateDistrictsData = [];
        let stateTotalRecords = 0;
        let stateSuccess = 0;
        let stateFail = 0;
        for (let i = 0; i < districts.length; i++) {
            const districtName = districts[i];
            console.log(`\n[${stateIndex}/${Object.keys(districtsByState).length}] ${stateName} - [${i+1}/${districts.length}] ${districtName}`);
            const districtData = await fetchRainfallForDistrict(stateName, districtName);
            stateDistrictsData.push(districtData);
            if (districtData.error) {
                failedDistricts++;
                stateFail++;
            } else {
                successfulDistricts++;
                stateSuccess++;
                stateTotalRecords += districtData.recordCount;
                totalRecords += districtData.recordCount;
            }
            if (i < districts.length - 1) {
                await delay(1000);
            }
        }
        allStateData.push({
            state: stateName,
            totalDistricts: districts.length,
            successfulDistricts: stateSuccess,
            failedDistricts: stateFail,
            totalRecords: stateTotalRecords,
            districts: stateDistrictsData
        });
    }
    const summary = {
        totalStatesProcessed: Object.keys(districtsByState).length,
        totalDistrictsProcessed: successfulDistricts + failedDistricts,
        successfulDistricts,
        failedDistricts,
        totalRainfallRecords: totalRecords,
        dateRange: {
            startDate: "2024-12-01",
            endDate: "2024-12-05"
        },
        timestamp: new Date().toISOString(),
        stateData: allStateData
    };
    const fileName = `rainfall_all_states_districts_${new Date().toISOString().split('T')[0]}.json`;
    fs.writeFileSync(fileName, JSON.stringify(summary, null, 2));
    console.log("\n" + "=".repeat(60));
    console.log("📊 SUMMARY REPORT");
    console.log("=".repeat(60));
    console.log(`✅ Successfully processed: ${successfulDistricts} districts`);
    console.log(`❌ Failed: ${failedDistricts} districts`);
    console.log(`📈 Total rainfall records: ${totalRecords}`);
    console.log(`💾 Data saved to: ${fileName}`);
    console.log("=".repeat(60));
    return summary;
}

fetchRainfallAllStates()
    .then(summary => {
        console.log("\n🎉 Process completed successfully!");
    })
    .catch(error => {
        console.error("\n💥 Process failed:", error.message);
    });