sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/chartExpendButton",
	"sap/ui/core/Fragment",
	"com/noveco/pmwb/utils/jsonDynTable",

], function (Controller, Util, Charts, chartFullScreen, Fragment, dynTable) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.CumulativeByPeriod", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);

			this._oModel = new sap.ui.model.json.JSONModel();
			// this._treeModel = this.getOwnerComponent().getModel('wbModel');

			this._uiModel = this.getOwnerComponent().getModel("headerModel");
			this.getView().setModel(this._uiModel, "header");

			Charts.draw21_portal_periodview(this._oModel, "column", this.getView().byId("idCumPeriodViewChart"));
			chartFullScreen.initExpandButton("idPerViewCumChartPanel", "htmlControl", "idPerViewCumChartContainer", this);

			const oView = this.getView();
			oView.setModel(this._oModel);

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
					id: "idOpenFragmentCum",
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

		closeKeyPopup: function () {
			if (this._oPopover) {
				this._oPopover.close();
			}
		},

		onReset: function () {
			const skipList = [];
			Util.resetModel(this._oModel, skipList);
		},

		initKeyFigures: function () {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/getKpiKeyFig", {
				method: "GET",
				urlParameters: {
					type: "CUMPERVIEW_KF"
				},
				success: function (oData, response) {
					this._oModel.setProperty("/kpi_params", oData.results);
				}.bind(this)
			});
		},

		onOpenNew: function () {
			this.byId("idReportType").setSelectedKey(Util.resText("C12")); //"COST REPORT"
			this.byId("idPeriod").setSelectedKey(Util.resText("C04")); //"AUTOMATIC"
			this.initKeyFigures();
		},

		onTreeRowSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_CUMUL_BY_PER")) {
				return;
			}
			this.fillTable();
		},

		onIconTabBarSelect: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_CUMUL_BY_PER")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_CUMUL_BY_PER", this.getOwnerComponent().getModel("mainModel"));
			this.fillTable();
		},

		onSelectionChange: function (oEvent) {

			const changeFld = oEvent.getSource().data("FieldName");

			switch (changeFld) {
				case "GV_PERIOD_FROM_329":
				case "GV_PERIOD_TO_329":
					Util.setGlobalVar("GV_PERIOD_LIMITS_SET", "X", null);
					break;
				default:
					Util.setGlobalVar("GV_PERIOD_LIMITS_SET", " ", null);
			}
			Util.setGlobalVar(changeFld, oEvent.getSource().getSelectedKey(), null, this.fillTable.bind(this));

			this.byId("idCumPeriodViewTable").removeStyleClass("totalRows");
			if (this.byId("idReportType").getSelectedKey() === Util.resText("C13")) { this.byId("idCumPeriodViewTable").addStyleClass("totalRows"); }

		},

		onChartViewButton: function (oEvent) {
			if (oEvent.getParameter("pressed")) { this.byId("idPVChartSplitter").setSize("50%"); }
			else { this.byId("idPVChartSplitter").setSize("0%"); }
		},

		setFilter: function (oEvent) {
			if (oEvent) { this.saveParameters(); }
			this.closeKeyPopup();
		},

		saveParameters: function () {

			const kpiParameters = this._oModel.getProperty("/kpi_params");
			if (!kpiParameters) { return; }

			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/setKpiKeyFig", {
				method: "GET",
				urlParameters: {
					type: "CUMPERVIEW_KF",
					value: JSON.stringify(kpiParameters)
				},
				success: function (oData, response) {
					this.fillTable();
				}.bind(this)
			});

		},

		fetchHeader: function () {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			const oFilter = [];
			oFilter.push(new sap.ui.model.Filter("ActiveTab", sap.ui.model.FilterOperator.EQ, "PeriodViewCum"));

			oModel.callFunction("/actionPerview", {
				method: "GET",
				urlParameters: {
					Action: "GET_CUM_PER_HEADER",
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

		fillTable: function () {

			const colorParam = [];
			colorParam.push({
				field: Util.resText("g_text_cash_out_cum"), //"Cash Out Cumul.",
				negColor: "red",
				posColor: "red"
			});
			colorParam.push({
				field: Util.resText("g_text_cash_out"), //"Cash Out",
				negColor: "red",
				posColor: "red"
			});
			colorParam.push({
				field: Util.resText("g_text_cash_in_cum"),
				negColor: "red",
				posColor: "green"
			});
			colorParam.push({
				field: Util.resText("g_text_cash_in"),
				negColor: "red",
				posColor: "green"
			});
			colorParam.push({
				field: Util.resText("T79"), //"Balance",
				negColor: "black",
				posColor: "black",
				bkgNegColor: "pink",
				bkgPosColor: "darkseagreen"
			});

			let feeds = this._oModel.getProperty("/kpi_params").reduce((acc, row) => acc.push(row.kpi_name) ? acc : acc, []);
			if ((this.byId("idReportType").getSelectedKey()) !== Util.resText("C12")) {
				feeds = feeds.concat(...[Util.resText("g_text_cash_in"), Util.resText("g_text_cash_out"), Util.resText("T79"),
				Util.resText("g_text_cash_in_cum"), Util.resText("g_text_cash_out_cum")
				]);
			}

			dynTable.loadTable({
				type: "CUM_BY_PERIOD",
				feeds: feeds
			}, this.byId("idCumPeriodViewTable"), this, colorParam)
				.then(function (dynData) {
					this.fetchHeader();
					const setSelectRange = (tabCols) => {
						const cols = tabCols?.filter(x => x.field !== "kpi" && x.field.slice(0, 4) !== "per0").map(x => x.label);
						if (cols?.length > 0) {
							this.byId("idPerFrom").setSelectedKey(cols[0]);
							this.byId("idPeriodTo").setSelectedKey(cols[cols.length - 1]);
						}
					};
					setSelectRange.call(this, dynData.tableCols);
					this.setGraph(dynData);
				}.bind(this));

		},

		graphParameters: function () {
			const parameters = {};

			switch (this.byId("idReportType").getSelectedKey()) {

				case Util.resText("C12"): //'COST REPORT':
					// parameters.feedList = ["Current Budget", "Estim.At Compl.", "Cost To Compl.", "Actual Costs", "Commitments"];
					parameters.feedList = [Util.resText("g_text_current_budget_m"), Util.resText("g_text_eac_m"), Util.resText("g_text_ctc_m"),
					Util.resText("g_text_actual_cost_m"), Util.resText("g_text_commitments_m")
					];

					if (Util.revenueFound()) { parameters.feedList = parameters.feedList.concat([Util.resText("g_text_actual_revenue_m"), Util.resText("g_text_plan_revenue_m")]); }
					parameters.color = ["#7EA8DE", "#C6DE7F", "#FFE570", "#C4B3EC", "#A9CCC5", "#C7AC89", "#DC8ABC"];
					parameters.type = ["bar", "bar", "bar", "line", "line", "line", "line"];
					parameters.secFeedRequired = false;

					this.getView().byId("idCumPeriodViewChart").setVizType("line");
					break;

				case Util.resText("C13"): //'CASH REPORT':
					// parameters.feedList = ["Cash In", "Cash Out", "Balance", "Cash In Cumul.", "Cash Out Cumul."];
					parameters.feedList = [Util.resText("g_text_cash_in"), Util.resText("g_text_cash_out"), Util.resText("T79"),
					Util.resText("g_text_cash_in_cum"), Util.resText("g_text_cash_out_cum")
					];

					parameters.color = ["#64c740", "#ff8f8f", "#ffec63", "#64c740", "#ff8f8f"];
					parameters.type = ["bar", "bar", "bar", "line", "line"];
					parameters.secFeedRequired = true;

					this.getView().byId("idCumPeriodViewChart").setVizType("combination");
					break;

				case Util.resText("C18"):
					// parameters.feedList = ["Cash In", "Cash Out", "Balance", "Cash In Cumul.", "Cash Out Cumul.", "Estim.At Compl."];
					parameters.feedList = [Util.resText("g_text_cash_in"), Util.resText("g_text_cash_out"), Util.resText("T79"),
					Util.resText("g_text_cash_in_cum"), Util.resText("g_text_cash_out_cum"), Util.resText("g_text_eac_m")
					];

					parameters.color = ["#64c740", "#ff8f8f", "#ffec63", "#64c740", "#ff8f8f", "#C6DE7F", "#DC8ABC"];
					parameters.type = ["bar", "bar", "bar", "bar", "line", "line", "line", "line"];
					if (Util.revenueFound()) { parameters.feedList = parameters.feedList.concat(["Plan Revenue"]); }
					parameters.secFeedRequired = true;

					this.getView().byId("idCumPeriodViewChart").setVizType("combination");
					break;
			}

			const kpiSelectedParams = this._oModel.getProperty("/kpi_params");
			const filterIndex = [];
			parameters.feedList.forEach((row, index) => {
				if (kpiSelectedParams.find(x => !x.chk_box && x.kpi_name === row)) { filterIndex.push(index); }
			});

			for (let i = filterIndex.length - 1; i >= 0; i--) {
				parameters.feedList.splice(filterIndex[i], 1);
				parameters.color.splice(filterIndex[i], 1);
				parameters.type.splice(filterIndex[i], 1);
			}

			if (!Util.revenueFound()) {
				[Util.resText("g_text_cash_in"), Util.resText("T79"), Util.resText("g_text_cash_in_cum")].forEach(function (row) {
					const index = parameters.feedList.indexOf(row);
					if (index >= 0) {
						parameters.feedList.splice(index, 1);
						parameters.color.splice(index, 1);
						parameters.type.splice(index, 1);
					}
				});
			}

			return parameters;
		},

		setGraph: function (oParams) {

			// GRAPH

			const customParams = this.graphParameters();
			const feedValue = customParams.feedList;
			const oType = customParams.type;

			const properties = {};

			properties.plotArea = {
				colorPalette: customParams.color,
				dataShape: {
					primaryAxis: oType
				},
				isSmoothed: true,
				dataPointStyle: {
					rules: Charts.charRule([Util.resText("g_text_current_budget_m")])
				}
			};

			const updateFeeds = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": feedValue
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});

			const feeds = [updateFeeds, feedCategory];

			const oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{period}"
				}],
				measures: oParams.measuresList,
				data: {
					path: "/c21"
				}
			});

			this.getView().byId("idCumPeriodViewChart").vizUpdate({
				feeds,
				properties,
				data: oDataset
			});

			this._oModel.setProperty("/c21", oParams.chart_data);
		}

	});

});