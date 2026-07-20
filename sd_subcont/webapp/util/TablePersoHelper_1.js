sap.ui.define([
	"sap/ui/base/Object",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Sorter",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/Dialog",
	"sap/m/IconTabBar",
	"sap/m/IconTabFilter",
	"sap/m/List",
	"sap/m/CustomListItem",
	"sap/m/HBox",
	"sap/m/VBox",
	"sap/m/CheckBox",
	"sap/m/Text",
	"sap/m/Label",
	"sap/m/Input",
	"sap/m/Select",
	"sap/m/Switch",
	"sap/m/Button",
	"sap/ui/core/Item",
	"sap/m/FlexItemData",
	"sap/m/OverflowToolbar",
	"sap/m/ToolbarSpacer",
	"sap/m/SegmentedButton",
	"sap/m/SegmentedButtonItem",
	"sap/m/SelectDialog",
	"sap/m/StandardListItem",
	"sap/ui/core/dnd/DragInfo",
	"sap/ui/core/dnd/DropInfo"
], function (
	BaseObject,
	JSONModel,
	Sorter,
	Filter,
	FilterOperator,
	Dialog,
	IconTabBar,
	IconTabFilter,
	List,
	CustomListItem,
	HBox,
	VBox,
	CheckBox,
	Text,
	Label,
	Input,
	Select,
	Switch,
	Button,
	CoreItem,
	FlexItemData,
	OverflowToolbar,
	ToolbarSpacer,
	SegmentedButton,
	SegmentedButtonItem,
	SelectDialog,
	StandardListItem,
	DragInfo,
	DropInfo
) {
	"use strict";

	return BaseObject.extend("com.bosch.rb1m.sd.sd_subcontr.util.TablePersoHelper", {

		/* =========================================================== */
		/* Lifecycle / Initialization                                  */
		/* =========================================================== */

		constructor: function (oTable, aColumnConfig, oTableModel, sDefaultVariant) {
			this._oTable = oTable;
			this._oTableModel = oTableModel || oTable.getModel();
			this._aColumnConfig = aColumnConfig || [];
			this._stateModel = new JSONModel({
				columns: [],
				sort: [],
				filter: [],
				group: []
			});
			this._originalState = JSON.stringify({
				columns: [],
				sort: [],
				filter: [],
				group: []
			});
			this._variantModel = new JSONModel({
				variants: [],
				selected: ""
			});
			this._oDialog = null;
			this._loadVariantsToModel();
			this._initDefaultState();

			this._stateModel.attachPropertyChange(() => {
				this._updateDirtyFlag();
			});
		},

		_initDefaultState: function () {
			if (!this._aColumnConfig || this._aColumnConfig.length === 0) {
				return;
			}
			const aColumns = this._aColumnConfig.map((oCol, iIndex) => ({
				key: oCol.key,
				visible: oCol.visible !== undefined ? oCol.visible : true,
				order: oCol.order !== undefined ? oCol.order : iIndex,
				width: oCol.width !== undefined ? oCol.width : "5rem",
				selected: oCol.selected !== undefined ? oCol.selected : iIndex === 0
			}));

			this._stateModel.setProperty("/columns", aColumns);
			this._stateModel.setProperty("/sort", []);
			this._stateModel.setProperty("/filter", []);
			this._stateModel.setProperty("/group", []);
			this._originalState = JSON.stringify(this._stateModel.getData());

			const sSelectedVariant = this._variantModel.getProperty("/selected");
			if (sSelectedVariant) {
				this._loadVariant(sSelectedVariant);
			}
		},

		/* =========================================================== */
		/* Main Dialog Layout                                          */
		/* =========================================================== */

		openDialog: function (sSelectedTabKey) {
			if (!this._oDialog) {
				this._oDialog = this._createDialogStructure();
				this._oDialog.setModel(this._stateModel, "state");
				this._oDialog.setModel(this._variantModel, "variant");
			}
			if (sSelectedTabKey && this._oTabBar) {
				this._oTabBar.setSelectedKey(sSelectedTabKey);
				this._oTabBar.getItems().forEach(oItem => {
					const sKey = oItem.getKey();
					if (sKey === "sortTab" || sKey === "filterTab" || sKey === "groupTab") {
						oItem.setVisible(false);
					}
				});
			}
			this._oDialog.open();
		},

		_createDialogStructure: function () {
			this._oTabBar = new IconTabBar({
				expandable: false,
				items: [
					this._columnsTab().setKey("columnTab"),
					this._sortTab().setKey("sortTab"),
					this._filterTab().setKey("filterTab"),
					this._groupTab().setKey("groupTab")
				]
			});

			return new Dialog({
				title: "View Settings",
				contentWidth: "650px",
				contentHeight: "500px",
				draggable: true,
				resizable: true,
				content: [this._oTabBar],
				buttons: [
					new Button({
						text: "Apply",
						type: "Emphasized",
						press: () => {
							this._applyState();
							this._oDialog.close();
						}
					}),
					new Button({
						text: "Close",
						press: () => this._oDialog.close()
					})
				]
			});
		},

		/* =========================================================== */
		/* Columns Tab & Drag-Drop Handling                            */
		/* =========================================================== */

		_columnsTab: function () {
			return new IconTabFilter({
				key: "columnTab",
				text: "Columns",
				content: [
					new List({
						mode: "SingleSelectMaster",
						includeItemInSelection: true,
						items: {
							path: "state>/columns",
							sorter: new Sorter("order", false),
							template: new CustomListItem({
								highlight: {
									path: "state>selected",
									formatter: (bSelected) => bSelected ? "Information" : "None"
								},
								content: new HBox({
									alignItems: "Center",
									justifyContent: "SpaceBetween",
									width: "100%",
									items: [
										new HBox({
											alignItems: "Center",
											width: "70%",
											items: [
												new CheckBox({
													id: this.createId ? this.createId("perso_cb") : undefined,
													selected: "{state>selected}",
													select: (oEvent) => {
														const oContext = oEvent.getSource().getBindingContext("state");
														const oObject = oContext.getObject();
														oObject.selected = oEvent.getParameter("selected");
														oObject.visible = oObject.selected;
														this._stateModel.refresh(true);
													}
												}).setLayoutData(new FlexItemData({ baseSize: "40px" })),
												new Text({
													text: "{state>key}",
													wrapping: false
												}).setLayoutData(new FlexItemData({ growFactor: 1, baseSize: "60%" })).addStyleClass("sapUiSmallMarginEnd"),
												new Input({
													value: "{state>width}",
													width: "80px"
												}).setLayoutData(new FlexItemData({ baseSize: "40%" })).addStyleClass("sapUiMediumMarginEnd")
											]
										}),
										new HBox({
											visible: "{= ${state>selected} === true }",
											alignItems: "Center",
											items: [
												new Button({
													icon: "sap-icon://collapse-group",
													tooltip: "Move First",
													enabled: "{= !${ui>/isDragging} }",
													press: (e) => this._moveColumn(this._getIndex(e), "first")
												}),
												new Button({
													icon: "sap-icon://slim-arrow-up",
													tooltip: "Move Up",
													enabled: "{= !${ui>/isDragging} }",
													press: (e) => this._moveColumn(this._getIndex(e), "up")
												}),
												new Button({
													icon: "sap-icon://slim-arrow-down",
													tooltip: "Move Down",
													enabled: "{= !${ui>/isDragging} }",
													press: (e) => this._moveColumn(this._getIndex(e), "down")
												}),
												new Button({
													icon: "sap-icon://expand-group",
													tooltip: "Move Last",
													enabled: "{= !${ui>/isDragging} }",
													press: (e) => this._moveColumn(this._getIndex(e), "last")
												})
											]
										}).addStyleClass("moveButtons")
									]
								})
							}).addStyleClass("columnRow")
						},
						dragDropConfig: [
							new DragInfo({ sourceAggregation: "items" }),
							new DropInfo({
								targetAggregation: "items",
								dropPosition: "Between",
								drop: (oEvent) => {
									const oDragged = oEvent.getParameter("draggedControl");
									const oDropped = oEvent.getParameter("droppedControl");
									const iFrom = this._getIndexFromItem(oDragged);
									const iTo = this._getIndexFromItem(oDropped);
									this._reorderByDrag(iFrom, iTo);
								}
							})
						]
					}).addStyleClass("columnRow")
				]
			});
		},

		/* =========================================================== */
		/* Sorting, Filtering, and Grouping Tabs                       */
		/* =========================================================== */

		_sortTab: function () {
			return new IconTabFilter({
				key: "sortTab",
				text: "Sort",
				content: [
					new OverflowToolbar({
						content: [
							new ToolbarSpacer(),
							new Button({
								text: "Add Sort",
								icon: "sap-icon://add",
								type: "Emphasized",
								press: () => {
									const aSort = this._stateModel.getProperty("/sort");
									const sFirstKey = Object.keys(this._meta || {})[0] || "";
									aSort.push({ key: sFirstKey, descending: false });
									this._stateModel.refresh(true);
								}
							})
						]
					}),
					new List({
						items: {
							path: "state>/sort",
							template: new CustomListItem({
								content: new HBox({
									alignItems: "Center",
									justifyContent: "Start",
									items: [
										new Text({ text: "Sort by" }).addStyleClass("sapUiTinyMarginEnd"),
										new Select({
											selectedKey: "{state>key}",
											width: "180px",
											items: this._getItems()
										}),
										new SegmentedButton({
											width: "120px",
											selectedKey: {
												path: "state>descending",
												formatter: (bValue) => bValue ? "true" : "false"
											},
											items: [
												new SegmentedButtonItem({ key: "false", icon: "sap-icon://sort-ascending", tooltip: "Ascending" }),
												new SegmentedButtonItem({ key: "true", icon: "sap-icon://sort-descending", tooltip: "Descending" })
											],
											selectionChange: (oEvent) => {
												const sKey = oEvent.getParameter("item").getKey();
												const oContext = oEvent.getSource().getBindingContext("state");
												oContext.getObject().descending = (sKey === "true");
												this._stateModel.refresh(true);
											}
										}).addStyleClass("sapUiTinyMarginBegin"),
										new Text({
											text: {
												path: "state>descending",
												formatter: (bValue) => bValue ? "Descending" : "Ascending"
											}
										}).addStyleClass("sapUiTinyMarginBegin"),
										new Button({
											icon: "sap-icon://delete",
											type: "Transparent",
											tooltip: "Remove Sort",
											press: (oEvent) => {
												const oContext = oEvent.getSource().getBindingContext("state");
												const iIndex = parseInt(oContext.getPath().split("/").pop(), 10);
												const aSort = this._stateModel.getProperty("/sort");
												aSort.splice(iIndex, 1);
												this._stateModel.refresh(true);
											}
										}).addStyleClass("sapUiTinyMarginBegin")
									]
								})
							})
						}
					})
				]
			});
		},

		_filterTab: function () {
			return new IconTabFilter({
				key: "filterTab",
				text: "Filters",
				visible: false,
				content: [
					new OverflowToolbar({
						content: [
							new ToolbarSpacer(),
							new Button({
								text: "Add Filter",
								icon: "sap-icon://add",
								type: "Emphasized",
								press: () => {
									const aFilter = this._stateModel.getProperty("/filter") || [];
									const sFirstKey = this._aColumnConfig[0]?.key || "TRAFF_LGT";
									aFilter.push({
										key: sFirstKey,
										operator: "EQ",
										value1: "",
										value2: "",
										values: [],
										exclude: false
									});
									this._stateModel.setProperty("/filter", aFilter);
									this._stateModel.refresh(true);
								}
							})
						]
					}),
					new List({
						id: this.createId ? this.createId("perso_filterColumnList") : undefined,
						noDataText: "No filters defined. Click 'Add Filter' to begin.",
						items: {
							path: "state>/filter",
							template: new CustomListItem({
								content: new HBox({
									alignItems: "Center",
									justifyContent: "Start",
									items: [
										new Select({
											selectedKey: "{state>operator}",
											width: "120px",
											change: () => this._stateModel.refresh(true),
											items: [
												new CoreItem({ key: "EQ", text: "Equals" }),
												new CoreItem({ key: "Contains", text: "Contains" }),
												new CoreItem({ key: "BT", text: "Between" }),
												new CoreItem({ key: "GT", text: "Greater Than" }),
												new CoreItem({ key: "LT", text: "Less Than" })
											]
										}).addStyleClass("sapUiTinyMarginEnd"),
										new Select({
											selectedKey: "{state>key}",
											width: "180px",
											items: this._getItems(),
											change: () => this._stateModel.refresh(true)
										}).addStyleClass("sapUiTinyMarginEnd"),
										this._createValueControl(),
										new ToolbarSpacer(),
										new Button({
											icon: "sap-icon://delete",
											type: "Transparent",
											press: (oEvent) => {
												const oContext = oEvent.getSource().getBindingContext("state");
												const iIndex = parseInt(oContext.getPath().split("/").pop(), 10);
												const aFilters = this._stateModel.getProperty("/filter");
												aFilters.splice(iIndex, 1);
												this._stateModel.setProperty("/filter", aFilters);
												this._stateModel.refresh(true);
											}
										})
									]
								}).addStyleClass("sapUiSmallMargin")
							})
						}
					})
				]
			});
		},

		_createValueControl: function () {
			return new HBox({
				alignItems: "Center",
				items: [
					new Input({
						value: "{state>value1}",
						placeholder: "Select criteria...",
						width: "160px",
						showValueHelp: true,
						valueHelpRequest: (e) => this._onFilterValueHelpRequest(e, "value1"),
						visible: {
							path: "state>operator",
							formatter: (sOp) => sOp !== "BT"
						}
					}),
					new HBox({
						alignItems: "Center",
						visible: {
							path: "state>operator",
							formatter: (sOp) => sOp === "BT"
						},
						items: [
							new Input({
								value: "{state>value1}",
								placeholder: "From...",
								width: "110px",
								showValueHelp: true,
								valueHelpRequest: (e) => this._onFilterValueHelpRequest(e, "value1")
							}).addStyleClass("sapUiTinyMarginEnd"),
							new Label({ text: "to" }).addStyleClass("sapUiTinyMarginEnd"),
							new Input({
								value: "{state>value2}",
								placeholder: "To...",
								width: "110px",
								showValueHelp: true,
								valueHelpRequest: (e) => this._onFilterValueHelpRequest(e, "value2")
							})
						]
					})
				]
			});
		},

		_groupTab: function () {
			return new IconTabFilter({
				key: "groupTab",
				text: "Group",
				content: [
					new OverflowToolbar({
						content: [
							new ToolbarSpacer(),
							new Button({
								text: "Add Group",
								icon: "sap-icon://add",
								type: "Emphasized",
								press: () => {
									const aGroup = this._stateModel.getProperty("/group");
									const sFirstKey = Object.keys(this._meta || {})[0] || "";
									aGroup.push({ key: sFirstKey });
									this._stateModel.refresh(true);
								}
							})
						]
					}),
					new List({
						items: {
							path: "state>/group",
							template: new CustomListItem({
								content: new HBox({
									alignItems: "Center",
									justifyContent: "Start",
									items: [
										new Select({
											selectedKey: "{state>key}",
											width: "200px",
											items: this._getItems()
										}),
										new Button({
											icon: "sap-icon://delete",
											type: "Transparent",
											tooltip: "Remove Group",
											press: (oEvent) => {
												const oContext = oEvent.getSource().getBindingContext("state");
												const iIndex = parseInt(oContext.getPath().split("/").pop(), 10);
												const aGroup = this._stateModel.getProperty("/group");
												aGroup.splice(iIndex, 1);
												this._stateModel.refresh(true);
											}
										}).addStyleClass("sapUiTinyMarginBegin")
									]
								})
							})
						}
					})
				]
			});
		},

		_onFilterValueHelpRequest: function (oEvent, sTargetProperty) {
			const oInput = oEvent.getSource();
			const oContext = oInput.getBindingContext("state");
			const sKey = oContext.getProperty("key");
			const sLabel = this._getLabelByKey(sKey);
			const oTableModel = this._oTableModel;
			if (!oTableModel) {
				return;
			}

			const aRowData = oTableModel.getProperty("/ItemsSet") || oTableModel.getProperty("/rows") || [];
			const aDistinctValues = [...new Set(aRowData.map(oRow => oRow[sKey]).filter(vVal => vVal !== undefined && vVal !== null && vVal !== ""))].sort();
			const oValueHelpModel = new JSONModel({
				items: aDistinctValues.map(sVal => ({ value: sVal }))
			});

			const oSelectDialog = new SelectDialog({
				title: `Select Value for ${sLabel}`,
				rememberSelections: false,
				items: {
					path: "/items",
					template: new StandardListItem({ title: "{value}", type: "Active" })
				},
				search: (oEvt) => {
					const sQuery = oEvt.getParameter("value");
					const oFilter = sQuery ? new Filter("value", FilterOperator.Contains, sQuery) : [];
					oEvt.getSource().getBinding("items").filter(oFilter);
				},
				confirm: (oEvt) => {
					const oSelectedItem = oEvt.getParameter("selectedItem");
					if (oSelectedItem) {
						oContext.getModel().setProperty(`${oContext.getPath()}/${sTargetProperty}`, oSelectedItem.getTitle());
						this._stateModel.refresh(true);
					}
					oSelectDialog.destroy();
				},
				cancel: () => oSelectDialog.destroy()
			});

			oSelectDialog.setModel(oValueHelpModel);
			oSelectDialog.open();
		},

		/* =========================================================== */
		/* Sorting & Reordering Operations                             */
		/* =========================================================== */

		_getIndex: function (oEvent) {
			const oContext = oEvent.getSource().getBindingContext("state");
			return parseInt(oContext.getPath().split("/").pop(), 10);
		},

		_getIndexFromItem: function (oItem) {
			const oContext = oItem.getBindingContext("state");
			return parseInt(oContext.getPath().split("/").pop(), 10);
		},

		_reorderByDrag: function (iFromIndex, iToIndex) {
			const aColumns = this._stateModel.getProperty("/columns");
			const [oColumn] = aColumns.splice(iFromIndex, 1);
			aColumns.splice(iToIndex, 0, oColumn);
			aColumns.forEach((oCol, iIdx) => {
				oCol.order = iIdx;
			});
			this._stateModel.refresh(true);
		},

		_moveColumn: function (iIndex, sDirection) {
			const aColumns = this._stateModel.getProperty("/columns");
			if (iIndex < 0 || iIndex >= aColumns.length) {
				return;
			}
			let iTarget = iIndex;
			switch (sDirection) {
				case "up":
					iTarget = iIndex - 1;
					break;
				case "down":
					iTarget = iIndex + 1;
					break;
				case "first":
					iTarget = 0;
					break;
				case "last":
					iTarget = aColumns.length - 1;
					break;
			}
			if (iTarget < 0 || iTarget >= aColumns.length) {
				return;
			}
			const [oColumn] = aColumns.splice(iIndex, 1);
			aColumns.splice(iTarget, 0, oColumn);
			aColumns.forEach((oCol, iIdx) => {
				oCol.order = iIdx;
			});
			this._stateModel.refresh(true);
		},

		_onMoveColumnPress: function (oEvent, sDirection) {
			const oItem = oEvent.getSource().getParent().getParent().getParent();
			const iIndex = oItem.getParent().indexOfItem(oItem);
			const aColumns = this._stateModel.getProperty("/columns");
			if (iIndex === -1) {
				return;
			}

			let iTarget = sDirection === "up" ? iIndex - 1 : iIndex + 1;
			if (iTarget < 0 || iTarget >= aColumns.length) {
				return;
			}

			const [oColumn] = aColumns.splice(iIndex, 1);
			aColumns.splice(iTarget, 0, oColumn);
			aColumns.forEach((oCol, iIdx) => {
				oCol.order = iIdx;
			});
			this._stateModel.refresh(true);
		},

		_getItems: function () {
			return this._aColumnConfig.map(oCol => new CoreItem({ key: oCol.key, text: oCol.label }));
		},

		_getLabelByKey: function (sKey) {
			const oCol = this._aColumnConfig.find(item => item.key === sKey);
			return oCol ? oCol.label : sKey;
		},

		_onSortDropdownChange: function (oEvent) {
			const sSelectedKey = oEvent.getParameter("selectedItem").getKey();
			const sKey = oEvent.getSource().getBindingContext("state").getProperty("key");
			let aSort = this._stateModel.getProperty("/sort") || [];
			aSort = aSort.filter(oSort => oSort.key !== sKey);

			if (sSelectedKey !== "None") {
				aSort.push({
					key: sKey,
					descending: sSelectedKey === "Descending"
				});
			}
			this._stateModel.setProperty("/sort", aSort);
		},

		_onGroupSwitchToggle: function (oEvent) {
			const bState = oEvent.getParameter("state");
			const sKey = oEvent.getSource().getBindingContext("state").getProperty("key");
			let aGroup = this._stateModel.getProperty("/group") || [];
			aGroup = aGroup.filter(oGroup => oGroup.key !== sKey);

			if (bState) {
				aGroup.push({ key: sKey });
			}
			this._stateModel.setProperty("/group", aGroup);
		},

		/* =========================================================== */
		/* UI Realignment & Variant State Persistence                 */
		/* =========================================================== */

		_applyState: function () {
			const oTable = this._oTable;
			const oStateData = this._stateModel.getData();
			const oModel = this._oTableModel;
			if (!oModel) {
				return;
			}

			let aRowData = oModel.getProperty("/ItemsSet") || oModel.getProperty("/rows") || [];
			if (!Array.isArray(aRowData)) {
				return;
			}
			aRowData = [...aRowData];

			// Process Local Filters
			oStateData.filter.forEach(oFilter => {
				if (oFilter.value1) {
					const sVal1 = String(oFilter.value1).toLowerCase();
					const sVal2 = oFilter.value2 ? String(oFilter.value2).toLowerCase() : "";

					aRowData = aRowData.filter(oRow => {
						const sRowVal = String(oRow[oFilter.key] || "").toLowerCase();
						switch (oFilter.operator) {
							case "Contains":
								return sRowVal.includes(sVal1);
							case "EQ":
								return sRowVal === sVal1;
							case "GT":
								return sRowVal > sVal1;
							case "LT":
								return sRowVal < sVal1;
							case "BT":
								return sRowVal >= sVal1 && sRowVal <= sVal2;
							default:
								return sRowVal.includes(sVal1);
						}
					});
				}
			});

			// Process Local Sorters
			oStateData.sort.forEach(oSort => {
				const sKey = oSort.key;
				const bDescending = !!oSort.descending;
				aRowData.sort((oA, oB) => {
					if (oA[sKey] === oB[sKey]) {
						return 0;
					}
					return bDescending ? (oA[sKey] < oB[sKey] ? 1 : -1) : (oA[sKey] > oB[sKey] ? 1 : -1);
				});
			});

			// Apply Column Visibility & Dimensions
			const aUIColumns = oTable.getColumns();
			oStateData.columns
				.filter(oColState => oColState.visible)
				.sort((oA, oB) => oA.order - oB.order)
				.forEach((oColState, iIndex) => {
					const oTargetCol = aUIColumns.find(oCol => oCol.data("p13nKey") === oColState.key);
					if (oTargetCol) {
						oTargetCol.setVisible(true);
						oTargetCol.setWidth(oColState.width);

						const oSortConfig = oStateData.sort.find(oSort => oSort.key === oColState.key);
						oTargetCol.setSorted(!!oSortConfig);
						oTargetCol.setSortOrder(oSortConfig ? (oSortConfig.descending ? "Descending" : "Ascending") : "None");

						if (oTable.indexOfColumn(oTargetCol) !== iIndex) {
							oTable.removeColumn(oTargetCol);
							oTable.insertColumn(oTargetCol, iIndex);
						}
					}
				});

			// Hide Non-visible Columns
			oStateData.columns
				.filter(oColState => !oColState.visible)
				.forEach(oColState => {
					const oTargetCol = aUIColumns.find(oCol => oCol.data("p13nKey") === oColState.key);
					if (oTargetCol) {
						oTargetCol.setVisible(false);
					}
				});

			oModel.setProperty("/ItemsSet", aRowData);
			oModel.setProperty("/rows", aRowData);

			if (oTable.getBinding("rows")) {
				oTable.getBinding("rows").refresh(true);
			}
			this._updateDirtyFlag();
		},

		_isDirty: function () {
			return JSON.stringify(this._stateModel.getData()) !== this._originalState;
		},

		_updateDirtyFlag: function () {
			const sSelected = this._variantModel.getProperty("/selected");
			if (!sSelected) {
				return;
			}
			const bDirty = this._isDirty();
			const aVariants = this._variantModel.getProperty("/variants") || [];
			const aUpdatedVariants = aVariants.map(oVar => {
				const sCleanKey = oVar.key.replace(" *", "");
				if (sCleanKey === sSelected) {
					return {
						key: sCleanKey,
						text: bDirty ? sCleanKey + " *" : sCleanKey
					};
				}
				return {
					key: sCleanKey,
					text: sCleanKey
				};
			});
			this._variantModel.setProperty("/variants", aUpdatedVariants);
		},

		_loadVariantsToModel: function () {
			const oVariants = JSON.parse(localStorage.getItem("subcon_variants") || "{}");
			if (!oVariants["Standard"]) {
				oVariants["Standard"] = {
					columns: [],
					sort: [],
					filter: [],
					group: []
				};
				localStorage.setItem("subcon_variants", JSON.stringify(oVariants));
			}
			const aKeys = Object.keys(oVariants);
			this._variantModel.setData({
				variants: aKeys.map(sKey => ({ key: sKey, text: sKey })),
				selected: "Standard"
			});
		},

		_loadVariant: function (sVariantName) {
			const oVariants = JSON.parse(localStorage.getItem("subcon_variants") || "{}");
			const oVariant = oVariants[sVariantName];
			if (!oVariant || oVariant.columns.length <= 0) {
				return;
			}
			// Safe clone utilizing native Object.assign to avoid jQuery.extend
			this._stateModel.setData(Object.assign({}, oVariant));
			this._originalState = JSON.stringify(this._stateModel.getData());
			this._variantModel.setProperty("/selected", sVariantName);
			this._updateDirtyFlag();
		},

		getId: function () {
			return this._oTable ? this._oTable.getId() + "_perso" : "subcon_perso";
		}
	});
});