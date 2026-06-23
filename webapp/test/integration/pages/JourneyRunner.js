sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"assettracker/assettracker/test/integration/pages/AssetList",
	"assettracker/assettracker/test/integration/pages/AssetObjectPage",
	"assettracker/assettracker/test/integration/pages/AssetHistoryObjectPage"
], function (JourneyRunner, AssetList, AssetObjectPage, AssetHistoryObjectPage) {
    'use strict';

    var runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('assettracker/assettracker') + '/test/flp.html#app-preview',
        pages: {
			onTheAssetList: AssetList,
			onTheAssetObjectPage: AssetObjectPage,
			onTheAssetHistoryObjectPage: AssetHistoryObjectPage
        },
        async: true
    });

    return runner;
});

