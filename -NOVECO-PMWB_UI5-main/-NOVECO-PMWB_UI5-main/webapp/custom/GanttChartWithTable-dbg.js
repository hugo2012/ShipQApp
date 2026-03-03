sap.ui.define([
	"sap/gantt/simple/GanttChartWithTable",
	"sap/gantt/simple/RenderUtils",
], function (Gantt, RenderUtils) {
	"use strict";

	return Gantt.extend("com.noveco.pmwb.custom.GanttChartWithTable", {

		init: function () {

			com.noveco.pmwb.custom.GanttChartWithTable = sap.ui.core.Renderer.extend(sap.gantt.simple.GanttChartWithTable);
			com.noveco.pmwb.custom.GanttPopoverExtension = sap.ui.core.Renderer.extend(sap.gantt.simple.GanttPopoverExtension);
			com.noveco.pmwb.custom.RenderUtils = sap.ui.core.Renderer.extend(sap.gantt.simple.RenderUtils);

			RenderUtils.renderMainRowShape = function (oRm, oShape, mOption, bShowParentRow) {
				// passing the mOption to save unnecessary calculation because of it's always the same for the row

				this.setSpecialProperties(oShape, mOption);

				// render main row shap in RenderManager
				// oShape.renderElement(oRm, oShape, null);
				if ((Object.keys(mOption.expandModel.mExpanded).indexOf(mOption.rowUid) === -1 && !mOption.rowExpanded) || bShowParentRow) {
					oShape.renderElement(oRm, oShape, null);
				}
				//	console.log(oShape.getShapeUid(),oShape._iBaseRowHeight);
				if (mOption.rowExpanded) {
					const rowHeight = oShape.getGanttChartBase().getTable().getRowHeight() + 1;
					// just in case the main row shapes had expanded shapes
					oShape._iBaseRowHeight = oShape._iBaseRowHeight !== rowHeight ? rowHeight : oShape._iBaseRowHeight;
					this.renderExpandShapesIfNecessary(oRm, oShape, mOption, bShowParentRow);
				}
			};

			RenderUtils.renderElementAnimation = function (oRm, oElement) {
				const mAnimationSettings = oElement.getAnimationProperties(oElement.getAnimationSettings());
				if (mAnimationSettings) {
					oRm.openStart("animate");
					oRm.attr("attributeName", "fill");
					oRm.attr("values", mAnimationSettings.values);
					oRm.attr("dur", mAnimationSettings.duration);
					oRm.attr("repeatCount", mAnimationSettings.repeatCount);
					oRm.openEnd().close("animate");
				}
			};

			com.noveco.pmwb.custom.GanttPopoverExtension.prototype._getDragDropOrResizingDom = function () {
				const oDragExtension = this.getGantt()._getDragDropExtension();
				const oResizer = this.getGantt()._getResizeExtension();
				if (oDragExtension.isDragging()) {
					return oDragExtension.$ghost?.get(0) | null;
				} else if (oResizer.isResizing()) {
					return {
						getBoundingClientRect: () => {
							return oResizer.getFrame();
						}
					};
				}
				return null;
			};
			com.noveco.pmwb.custom.GanttChartWithTableRenderer = sap.ui.core.Renderer.extend(sap.gantt.simple.GanttChartWithTableRenderer);
			com.noveco.pmwb.custom.GanttChartWithTable.prototype.init.call(this);
		},
		renderer: {}
	});
});