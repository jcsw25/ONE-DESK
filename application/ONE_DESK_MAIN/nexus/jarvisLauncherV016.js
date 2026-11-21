'use strict';
// Optional Windows Task Scheduler entry. Uses the existing ONE DESK app process.
// The local application never receives real-broker execution authority here.
process.env.PORT='3020';
process.env.MOCK='0';
process.env.LUNA_DESK_OFFLINE='0';
process.env.LUNA_DESK_NO_REAL_TRADING='1';
process.env.LUNA_SUPERVISED_RESEARCH='0';
require('./server');
