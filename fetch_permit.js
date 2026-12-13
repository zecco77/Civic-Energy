import https from 'https';

https.get('https://data.cityofchicago.org/resource/ydr8-5enu.json?$limit=1', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log(data));
});
