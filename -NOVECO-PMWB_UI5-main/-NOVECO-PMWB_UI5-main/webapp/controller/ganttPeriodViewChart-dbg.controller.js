sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/chartExpendButton",
	"com/noveco/pmwb/utils/jsonDynTable",
	"com/noveco/pmwb/utils/constParam",

], function (Controller, Charts, Util, chartFullScreen, dynTable, constParam) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.ganttPeriodViewChart", {

		onInit: function () {

			// sap.ui.getCore().getEventBus().subscribe("ganttChart", "Open", this.onGanttChart, this);
			sap.ui.getCore().getEventBus().subscribe("ganttTree", "RowSelected", this._onGanttTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("ganttTree", "init_chart", this._init_chart, this);
			sap.ui.getCore().getEventBus().subscribe("ganttTree", "init_tab", this._init_tab, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onCancelGantt, this);

			this._oModel = new sap.ui.model.json.JSONModel();

			const oView = this.getView();
			oView.setModel(this._oModel);
			Util.setGlobalVar("GV_PERIOD_LIMITS_SET", " ", null);

		},

		onGanttChart: function (c, e, d) {
			if (!d) { return; }
		},

		onCancelGantt: function () {
			Util.resetModel(this._oModel, []);
		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("ganttTree", "RowSelected", this._onGanttTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("ganttTree", "init_chart", this._init_chart, this);
			sap.ui.getCore().getEventBus().unsubscribe("ganttTree", "init_tab", this._init_tab, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onCancelGantt, this);
		},

		_onGanttTreeRowSelected: function (c, e, d) {
			if (!d.status) { return; }

			switch (d.name) {
				case "perViewChartCum":
				case "perViewChart":
					this._init_chart(c, e, d);
					break;
				case "perViewTabCum":
				case "perViewTab":
					this._init_tab(c, e, d);
					break;
			}
		},

		_init_chart: function (c, e, d) {
			this._chart = sap.ui.getCore().byId("idPeriodViewGantt");
			Charts.formatPattern();
			chartFullScreen.initExpandButton("ganttKPIPanel", "htmlControl", "idPerViewChartContainer", this);

			dynTable.loadTable({
				type: d.type,
				id: d.name
			}, null, this)
				.then(function (dynData) {
					this._oModel.setProperty("/dynData", dynData);
					this.setGraph(this._oModel.getProperty("/dynData"), d.type);
				}.bind(this));
		},

		_init_tab: function (c, e, d) {
			this._table = sap.ui.getCore().byId("idPeriodViewTable");

			dynTable.loadTable({
				type: d.type,
				id: d.name
			}, this._table, this)
				.then(function (dynData) {
					this._oModel.setProperty("/dynData", dynData);
				}.bind(this));

		},

		graphParameters: function (oParams) {
			return [Util.resText("g_text_current_budget_m"), Util.resText("g_text_eac_m"),
			Util.resText("g_text_ctc_m"), Util.resText("g_text_actual_cost_m"),
			Util.resText("g_text_commitments_m")
			].reduce(function (acc, row) {
				acc.feedList.push(row);
				acc.color.push(constParam.graphColors(row));
				const measuresList = oParams.measuresList.find(x => x.name === row);
				if (measuresList) { acc.measuresList.push(measuresList); }
				return acc;
			}, {
				feedList: [],
				color: [],
				measuresList: []
			});
		},

		setGraph: function (oParams, type = "CUM_BY_PERIOD") {

			const customParams = this.graphParameters(oParams);
			const { feedList, color } = customParams;

			const feeds = [];

			const updateFeeds = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": feedList
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});
			feeds.push(updateFeeds);
			feeds.push(feedCategory);

			const oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{period}"
				}],
				measures: customParams.measuresList,
				data: {
					path: "/c21"
				}
			});

			this._oModel.setProperty("/c21", oParams.chart_data);
			Charts.draw21_gantt_periodview({
				oDataset,
				oFeeds: feeds,
				oModel: this._oModel,
				chartType: type === "CUM_BY_PERIOD" ? "line" : "column",
				oVizFrame: this._chart,
				colorPalette: color,
				dataPointStyle: {
					rules: Charts.charRule([Util.resText("g_text_current_budget_m")])
				},
			});
		},

		formatFloat: function (oValue) {
			if (oValue) { return parseFloat(oValue).toFixed(0); }
			else { return null; }
		},
	});

});