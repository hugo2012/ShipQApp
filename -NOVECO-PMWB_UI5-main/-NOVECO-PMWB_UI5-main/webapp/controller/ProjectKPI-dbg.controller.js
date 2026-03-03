sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/Util",
	"sap/viz/ui5/controls/VizFrame"

], function (Controller, Charts, Util, VizFrame) {
	// "use strict";

	//	var oCardsModel = new sap.ui.model.json.JSONModel();
	return Controller.extend("com.noveco.pmwb.controller.ProjectKPI", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().subscribe("resources", "init", this.onReadKPI, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);

			this._oModel = new sap.ui.model.json.JSONModel();
			this._uiModel = this.getOwnerComponent().getModel("headerModel");

			const oView = this.getView();
			oView.setModel(this._oModel);
			oView.setModel(this._uiModel, "header");
			oView.setModel(this.getOwnerComponent().getModel("textModel"), "text");

			this.oCharts = [];
		},

		onExit: function () {

			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("resources", "init", this.onReadKPI, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);

			this.oCharts.forEach(function (graph) {
				graph.destroy();
			});
		},

		onAfterRendering: function () {
			this.byId("idKpiSplitter").invalidate();
			this.byId("bottomSplitter").invalidate();
		},

		onReset: function () {
			const skipList = [];
			Util.resetModel(this._oModel, skipList);
			this.drawKPIGraphs();
		},

		onTabSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_PROJECT_KPI")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_PROJECT_KPI", this.getOwnerComponent().getModel("mainModel"));
			this.drawKPIGraphs();

		},

		onReadKPI: function () {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/graph_layout", {
				method: "GET",
				urlParameters: {
					Screen: "KPISCREEN"
				},
				success: (oData, response) => {

					const oGraphType = Charts.getChartTypes();
					const defaultGraphs = ["09", "01", "11", "19"];
					this._graphs = [];
					oData.results.forEach((row, idx) => {

						const graphName = row.GraphName.length > 0 ? row.GraphName : defaultGraphs[idx];
						const graphType = oGraphType[+graphName - 1];
						const graphPosition = "id" + row.GraphPos;

						this._graphs.push({
							graphNumber: graphName,
							graphType,
							graphPosition
						});

						const oVizFrame = new VizFrame("chart_" + graphPosition, {
							width: "100%",
							height: "100%",
							uiConfig: {
								"applicationSet": "fiori"
							},
						});

						this.oCharts.push(oVizFrame);

						oVizFrame.setModel(this._oModel);

						oVizFrame.addStyleClass("kpiGraphBorder sapUiSizeCompact");

						switch (graphName) {
							case "01":
								this.byId(graphPosition).addContent(new sap.ui.core.HTML("gaugeArea2", { content: "<canvas id='gaugeArea2'></canvas>" }));
								this.byId(graphPosition).addContent(new sap.ui.core.HTML("gaugeText2", { content: "<div id='gaugeText2'></div>" }));
								break;
							case "02":
								const oDelta = sap.ui.xmlfragment(this.getView().getId(), "com.noveco.pmwb.view.f.DeltaChart", this);
								this.byId(graphPosition).addContent(oDelta);
								break;
							default:
								Charts["draw" + graphName](this._oModel, graphType, oVizFrame);
								this.byId(graphPosition).addContent(oVizFrame);
						}

					});

				}
			});
		},

		drawKPIGraphs: function () {
			Util.setBusyTabPanel(true);
			const oModel = this.getOwnerComponent().getModel("mainModel");

			oModel.read("/KPISet", {
				urlParameters: {
					"$expand": "KPICardGraph"
				},
				success: (oData) => {
					this.RevenueSection(oData);
					const rData = Charts.mapKpiFields(oData.results[0]);
					const bRevenue = Util.revenueFound();
					this._graphs.forEach((row, index) => {
						Charts["setChart_" + row.graphNumber](rData, row.graphNumber === "01" ? "gaugeArea2" : "chart_" + row.graphPosition,
							bRevenue, this);
					});
					delete oData.results[0].KPICardGraph;
					this._oModel.setProperty("/data", oData.results[0]);

					if (+oData.results[0].BudgetDeficit < 0) {
						this.byId("idBudgetText").removeStyleClass("kpiValueHighlight");
						this.byId("idBudgetText").addStyleClass("budgetInRed");
					} else {
						this.byId("idBudgetText").removeStyleClass("budgetInRed");
						this.byId("idBudgetText").addStyleClass("kpiValueHighlight");
					}
					Util.setBusyTabPanel(false);
				}

			});
		},

		onTreeRowSelected: function (c, e, d) {
			if (!d || !Util.navigationCheck("TAB_PROJECT_KPI")) {
				return;
			}
			this.drawKPIGraphs();
		},

		onIconTabBarSelect: function (d) {
			const key = d.getParameter("key");
			if (key === "0") {
				this.byId("idGridBox").setVisible(true);
				this.byId("idGridBoxRev").setVisible(false);
			} else {
				this.byId("idGridBox").setVisible(false);
				this.byId("idGridBoxRev").setVisible(true);
			}
		},

		RevenueSection: function (oData) {

			if (!Util.revenueFound()) {
				this.byId("revenue").setVisible(false);
				this.byId("header0").fireSelect({
					key: "0"
				});
			} else {
				this.byId("revenue").setVisible(true);
			}
		},

		formatFloat: function (oValue) {
			if (oValue) { return parseFloat(oValue).toFixed(0); }
			else { return null; }
		}
	});
});