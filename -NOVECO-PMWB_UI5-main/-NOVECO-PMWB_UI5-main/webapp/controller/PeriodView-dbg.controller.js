sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/chartExpendButton",
	"sap/ui/core/Fragment",
	"com/noveco/pmwb/utils/jsonDynTable",
	"com/noveco/pmwb/utils/constParam",

], function (Controller, Util, Charts, chartFullScreen, Fragment, dynTable, constParam) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.PeriodView", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);

			this._uiModel = this.getOwnerComponent().getModel("headerModel");
			this.getView().setModel(this._uiModel, "header");

			this._treeModel = this.getOwnerComponent().getModel("wbModel");

			this._oModel = new sap.ui.model.json.JSONModel();
			this._oModel.setData({
				data: []
			});

			const oView = this.getView();
			oView.setModel(this._oModel);

			Charts.draw21_portal_periodview(this._oModel, "column", this.getView().byId("idPeriodViewChart"));
			chartFullScreen.initExpandButton("idPerViewChartPanel", "htmlControl", "idPerViewChartContainer", this);

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
		},

		onKeyFigures: function () {
			const oButton = this.byId("idKeyFig");
			if (!this._oPopover) {
				Fragment.load({
					id: "idOpenFragment",
					name: "com.noveco.pmwb.view.f.kpiKeyFigures",
					controller: this
				}).then(function (oPopover) {
					this._oPopover = oPopover;
					this.getView().addDependent(this._oPopover);
					this._oPopover.setModel(this._oModel);
					this._oPopover.openBy(oButton);
				}.bind(this));
			} else {
				this._oPopover.openBy(oButton);
			}
		},


		initKeyFigures: function () {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/getKpiKeyFig", {
				method: "GET",
				urlParameters: {
					type: "PERVIEW_KF"
				},
				success: function (oData, response) {
					this._oModel.setProperty("/kpi_params", oData.results);
				}.bind(this)
			});
		},

		saveParameters: function () {

			const kpiParameters = this._oModel.getProperty("/kpi_params");
			if (!kpiParameters) { return; }

			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/setKpiKeyFig", {
				method: "GET",
				urlParameters: {
					type: "PERVIEW_KF",
					value: JSON.stringify(kpiParameters)
				},
				success: function (oData, response) {
					this.fillTable();
				}.bind(this)
			});
		},

		closeKeyPopup: function () {
			if (this._oPopover) { this._oPopover.close(); }
		},

		onReset: function () {
			const skipList = [];
			Util.resetModel(this._oModel, skipList);
		},

		onTreeRowSelected: function (c, e, d) {
			if (!d || !Util.navigationCheck("TAB_PER_VIEW")) {
				return;
			}
			this.fillTable();
		},

		onIconTabBarSelect: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_PER_VIEW")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_PER_VIEW", null);
			this.fillTable();
		},

		onChartViewButton: function (oEvent) {
			if (oEvent.getParameter("pressed")) { this.byId("idPVChartSplitter").setSize("50%"); }
			else { this.byId("idPVChartSplitter").setSize("0%"); }
		},

		onOpenNew: function () {
			this.byId("idCalendarType").setSelectedKey("CALENDAR PERIODS");
			this.byId("idPeriod").setSelectedKey("AUTOMATIC");
			this.initKeyFigures();
		},

		onSelectionChange: function (oEvent) {

			const changeFld = oEvent.getSource().data("FieldName");
			const selectedKey = oEvent.getParameter("selectedItem").getKey();

			switch (changeFld) {
				case "GV_PERIOD_FROM_328":
				case "GV_PERIOD_TO_328":
					Util.setGlobalVar("GV_PERIOD_LIMITS_SET", "X", null);
					break;
				default:
					Util.setGlobalVar("GV_PERIOD_LIMITS_SET", " ", null);
			}
			Util.setGlobalVar(changeFld, selectedKey, null, this.fillTable.bind(this));
		},

		fetchHeader: function () {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			const oFilter = [];
			oFilter.push(new sap.ui.model.Filter("ActiveTab", sap.ui.model.FilterOperator.EQ, "PeriodView"));

			oModel.callFunction("/actionPerview", {
				method: "GET",
				urlParameters: {
					Action: "GET_PERVIEW_HEADER",
					Value: ""
				},
				success: function (oData, response) {
					this._oModel.setProperty("/ui", oData.perviewAction);
				}.bind(this),
				error: function (oError) { }
			});

			oModel.read("/DropDownsSet", {
				filters: oFilter,
				success: function (oData) {
					this._oModel.setProperty("/DDSet", oData.results);
				}.bind(this)
			});
		},

		fillTable: function (context) {
			dynTable.loadTable({
				type: "PERIOD_VIEW",
				feeds: this._oModel.getProperty("/kpi_params").reduce((acc, row) => acc.push(row.kpi_name) ? acc : acc, [])
			}, this.byId("idPeriodViewTable"), this)
				.then(function (dynData) {
					this.fetchHeader();
					this._oModel.setProperty("/dynData", dynData);
					this.setGraph(dynData);

				}.bind(this));

		},

		setFilter: function (oEvent) {
			if (oEvent) {
				this.saveParameters();
			}
			this.closeKeyPopup();
		},

		graphParameters: function (oParams) {
			// var parameters = {};
			// parameters.color = [];

			// var feedList = ["Current Budget", "Estim.At Compl.", "Cost To Compl.", "Act. Costs", "Commitments","Actual Revenue", "Plan Revenue","Cash In","Cash Out"];

			var kpiSelectedParams = this._oModel.getProperty("/kpi_params");
			return [Util.metaText.call(this, "CurrentBudget"), Util.resText("g_text_eac_m"),
			Util.resText("g_text_ctc_m"), Util.resText("g_text_actual_cost_m"),
			Util.resText("g_text_commitments_m"), Util.resText("g_text_past_plan_costs"), Util.resText("g_text_actual_revenue_m"),
			Util.resText("g_text_plan_revenue_m"), Util.resText("g_text_cash_in"), Util.resText("g_text_cash_out")
			].reduce((acc, row) => {

				var isKPIVisible = function (param) {
					return kpiSelectedParams.find(x => param === x.kpi_name && x.chk_box) ? true : false;
				};

				var isRevenueFeed = function (param) {
					return [Util.resText("g_text_actual_revenue_m"), Util.resText("g_text_plan_revenue_m"), Util.resText("g_text_cash_in")].find(x => x === param) ? true : false;
				};

				if ((Util.revenueFound() && isRevenueFeed(row) || !isRevenueFeed(row)) && isKPIVisible(row)) {
					acc.feedList.push(row);
					acc.color.push(constParam.graphColors(row));
				}

				var measuresList = oParams.measuresList.find(x => x.name === row);
				if (measuresList) { acc.measuresList.push(measuresList); }

				return acc;
			}, {
				feedList: [],
				color: [],
				measuresList: []
			});

		},

		setGraph: function (oParams) {

			// GRAPH

			var customParams = this.graphParameters(oParams);
			var feedValue = customParams.feedList;
			var oColor = customParams.color;

			var properties = {},
				feeds = [],
				oMeasures = [];

			properties.plotArea = {
				colorPalette: oColor,
				isSmoothed: true,
				dataPointStyle: {
					rules: Charts.charRule([Util.metaText.call(this, "CurrentBudget")])
				}
			};

			var updateFeeds = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": feedValue
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});

			feeds = [updateFeeds, feedCategory];

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{period}"
				}],
				measures: customParams.measuresList,
				data: {
					path: "/c21"
				}
			});

			this.getView().byId("idPeriodViewChart").vizUpdate({
				feeds: feeds,
				properties: properties,
				data: oDataset
			});

			this._oModel.setProperty("/c21", oParams.chart_data);
		}

	});

});