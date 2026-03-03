sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/chartExpendButton",
	"sap/suite/ui/commons/ChartContainer",
	"sap/suite/ui/commons/ChartContainerContent",
	"sap/viz/ui5/controls/VizFrame",
	"sap/ui/core/HTML",
	"sap/ui/model/Filter"

], function (Controller, Charts, Util, chartFullScreen, ChartContainer, ChartContainerContent, VizFrame, HTML, Filter) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.ProjectKPIGraphs", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().subscribe("resources", "init", this.onReadKPI, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);

			this._oModel = new sap.ui.model.json.JSONModel({
				data: []
			});

			const oView = this.getView();
			oView.setModel(this._oModel);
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
			this.byId("splitter1").invalidate();
			this.byId("splitter2").invalidate();
			this.byId("splitter3").invalidate();
			this.byId("splitter4").invalidate();
		},

		onReset: function () {
			const skipList = [];
			Util.resetModel(this._oModel, skipList);
			this.drawKPIGraphs();
		},

		onReadKPI: function () {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/graph_layout", {
				method: "GET",
				urlParameters: {
					Screen: "GRAPH"
				},
				success: function (oData, response) {
					const oGraphType = Charts.getChartTypes();

					oData.results.forEach(function (row, idx) {

						const graphNumber = row.GraphName;
						const graphType = oGraphType[+row.GraphName - 1];
						const graphPosition = "id" + row.GraphPos.replace("R", "").replace("C", "").replace("_", "");

						if (!this._graphs) { this._graphs = []; }

						this._graphs.push({
							graphNumber: graphNumber,
							graphType: graphType,
							graphPosition: graphPosition
						});

						const oVizFrame = new VizFrame("chart_" + graphPosition, {
							width: "100%",
							height: "100%",
							uiConfig: {
								"applicationSet": "fiori"
							}
						});

						this.oCharts.push(oVizFrame);

						oVizFrame.addStyleClass("kpiGraphBorder sapUiSizeCompact");

						switch (row.GraphName) {
							case "01":
								const html1 = new HTML("gaugeArea1", { content: "<canvas id='gaugeArea1'></canvas>" });
								this.byId(graphPosition).addContent(html1);
								const html2 = new HTML("gaugeText", { content: "<div id='gaugeText1'></div>" });
								this.byId(graphPosition).addContent(html2);
								break;
							case "02":
								const oDelta = sap.ui.xmlfragment(this.getView().getId(), "com.noveco.pmwb.view.f.DeltaChart", this);
								this.byId(graphPosition).addContent(oDelta);
								break;
							default:
								if (row.GraphName.length > 0) {
									Charts["draw" + row.GraphName](this._oModel, graphType, oVizFrame);
									// this.byId(graphPosition).addContent(oVizFrame);

									if (+row.GraphName >= 11 && +row.GraphName <= 14) {

										const chartContainer = new ChartContainer("kpiGraphContainer" + row.GraphName, {
											showFullScreen: true,
											showZoom: false,
											showPersonalization: false,
											autoAdjustHeight: true,

										}).addStyleClass("hideChartToolbar sapUiSizeCompact");

										const chartContainerContent = new ChartContainerContent("idContainerContent" + row.GraphName);
										chartContainerContent.setContent(oVizFrame);
										chartContainer.addContent(chartContainerContent);
										this.byId(graphPosition).addContent(chartContainer);
										chartFullScreen.initExpandButton(graphPosition, "htmlControl" + row.GraphName, "kpiGraphContainer" + row.GraphName, this);

									} else { this.byId(graphPosition).addContent(oVizFrame); }
								}
						}

					}.bind(this));

				}.bind(this)
			});
		},

		onTabSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_GRAPH_KPI")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_GRAPH_KPI", this.getOwnerComponent().getModel("mainModel"));
			this.drawKPIGraphs();
		},

		onTreeRowSelected: function (c, e, d) {
			if (!d || !Util.navigationCheck("TAB_GRAPH_KPI")) {
				return;
			}
			this.drawKPIGraphs();
		},

		deltaCalculate: function (original, current) {
			return Charts.numberLocal(+parseFloat(original).toFixed(0) - +parseFloat(current)).toLocaleString();
		},

		formatFloat: function (oValue) {
			if (oValue) {
				return +parseFloat(oValue).toFixed(0);
			}
			return null;
		},

		drawKPIGraphs: function () {
			const oModel = this.getOwnerComponent().getModel("mainModel");

			const oFilter = [];
			oFilter.push(new Filter("Objnr", sap.ui.model.FilterOperator.EQ, Util.getObjnr()));

			oModel.read("/KPISet", {
				filters: oFilter,
				urlParameters: {
					"$expand": "KPICardGraph"
				},
				success: (oData) => {

					this._oModel.setProperty("/data", oData.results[0]);
					const rData = Charts.mapKpiFields(oData.results[0]);

					try {
						const bRevenue = Util.revenueFound();
						this._graphs.forEach((row, index) => {
							Charts["setChart_" + row.graphNumber](rData, row.graphNumber === "01" ? "gaugeArea1" : "chart_" + row.graphPosition,
								bRevenue, this);
						});
					} catch (err) {
						console.log(err);
					}
					Util.setBusyTabPanel(false);
				},
				error: () => {
					Util.setBusyTabPanel(false);
				}

			});
		}

	});

});